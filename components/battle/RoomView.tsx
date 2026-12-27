"use client";

import { Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useState } from "react";
import { leave } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { playerName, type Award, type Room, type Special } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Buildup } from "./Buildup";
import { Chat } from "./Chat";
import { CodeTiles } from "./CodeTiles";
import { Debate } from "./Debate";
import { EmoteArt, Scraps } from "./Emote";
import { Finale } from "./Finale";
import css from "./fun.module.css";
import { PlayerList } from "./PlayerList";
import { EmoteTray, PhraseRow, useStickers } from "./Reactions";
import { ReadNext, type Shelved } from "./ReadNext";
import { DebateRules, Rules } from "./Rules";
import { Scribble } from "./Scribble";
import { ShareResult } from "./ShareResult";
import { SoundButton } from "./SoundButton";
import { StartForm, StartNow } from "./StartForm";
import { useRoom } from "./useRoom";
import { Verdicts } from "./Verdicts";
import { Versus } from "./Versus";
import { Winner } from "./Winner";

/** One room, from waiting for friends to the winner. */
export function RoomView({
  first,
  library,
  awards,
}: {
  first: Room;
  library: Shelved[];
  awards: Award[];
}) {
  const { battle: t, auth } = useI18n().messages;
  const { room, offset, lost, refresh } = useRoom(first);
  const { send, layer } = useStickers(room, refresh);
  const playing = room.status === "playing";
  const router = useRouter();
  // A finished game may have unlocked something, so ask for the awards again.
  const finished = room.status === "finished";
  useEffect(() => {
    if (finished) router.refresh();
  }, [finished, router]);
  const [before] = useState(awards);
  const fresh = awards.filter(
    ({ emote, have, need }) =>
      have >= need &&
      before.some((old) => old.emote === emote && old.have < old.need),
  );
  const alone = room.players.length < 2;
  const host = room.players.find((player) => player.host);
  const canStart =
    room.game !== "book" &&
    !playing &&
    Boolean(host?.me) &&
    // Someone who played alone can go again. Others wait for a friend.
    (!alone || finished);
  // The AI may have failed to score a debate. Then there is no winner.
  const scored = room.game !== "topic" || Boolean(room.debate?.verdict);

  // A game that ends while you watch builds up to its result.
  const opening = room.game === "topic" ? "build" : "finale";
  const [stage, setStage] = useState<"build" | "finale" | "seen">(finished ? "seen" : opening);
  if (playing && stage !== opening) setStage(opening);
  const next = useCallback(
    () => setStage((now) => (now === "build" ? "finale" : "seen")),
    [],
  );
  const building = finished && scored && stage === "build";
  const top = Math.max(...room.players.map((player) => player.score));

  const waitingFor =
    room.game === "book"
      ? t.notReady
      : alone
        ? finished
          ? ""
          : t.needFriends
        : host && !host.me
          ? fill(t.waitingFor, { name: playerName(host, auth.guestName) })
          : "";

  return (
    <div className="lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-16">
      {layer}
      {finished && scored && top > 0 && stage === "finale" && (
        <Finale room={room} onDone={next} />
      )}
      {room.status === "waiting" && room.players.length === 2 && <Versus room={room} />}
      <div className="relative min-w-0">
        <SoundButton />
        {playing && room.round ? (
          <Scribble
            room={room}
            round={room.round}
            library={library}
            offset={offset}
            refresh={refresh}
            react={alone ? undefined : send}
            awards={awards}
          />
        ) : playing && room.debate ? (
          <Debate
            room={room}
            debate={room.debate}
            offset={offset}
            refresh={refresh}
            react={alone ? undefined : send}
            awards={awards}
          />
        ) : building ? (
          <Buildup room={room} onDone={next} />
        ) : (
          <>
            {room.status === "finished" ? (
              <>
                {scored ? (
                  <Winner key={stage} room={room} />
                ) : (
                  <div className="text-center">
                    <EmoteArt kind="cry" live className="size-32" />
                    <h1 className="font-serif text-title font-medium text-balance">
                      {t.debate.notJudged}
                    </h1>
                  </div>
                )}
                {fresh.map(({ emote }) => (
                  <Unlocked key={emote} emote={emote} />
                ))}
                {!alone && (
                  <div className="mx-auto mt-6 max-w-96 lg:hidden">
                    <EmoteTray send={send} awards={awards} />
                    <PhraseRow send={send} />
                  </div>
                )}
              </>
            ) : (
              <div className="text-center">
                <div className="mb-2 flex items-end justify-center">
                  <EmoteArt kind="fire" live className="size-20 lg:size-28" />
                  <EmoteArt kind="wow" live className="-mx-1 size-24 lg:size-32" />
                  <EmoteArt kind="laugh" live className="size-20 lg:size-28" />
                </div>
                <h1 className="font-serif text-title font-medium text-balance">
                  {t.games[room.game].name}
                </h1>
                <p className="mt-2 text-balance text-muted">{t.games[room.game].about}</p>
              </div>
            )}
            {canStart &&
              (room.game === "scribble" ? (
                <StartForm room={room} onStart={refresh} />
              ) : (
                <StartNow room={room} onStart={refresh} />
              ))}
            {finished && scored && top > 0 && <ShareResult room={room} />}
            {room.status === "finished" && <Verdicts room={room} />}
            {room.status === "finished" && (
              <ReadNext library={library} authors={room.authors} />
            )}
            <Invite code={room.code} main={!canStart} />
          </>
        )}
        <p role="status" className="min-h-5 text-center text-sm text-muted">
          {lost ? t.reconnecting : playing || building ? "" : waitingFor}
        </p>
      </div>
      <div className="min-w-0 lg:-mt-8">
        {/* The scores must not give the winner away. */}
        <PlayerList
          room={building && room.debate ? { ...room, debate: { ...room.debate, verdict: null } } : room}
        />
        {/* After a game alone there is nobody to talk to. */}
        {!playing && !(alone && room.status === "finished") && (
          <Chat room={room} refresh={refresh} sticker={send} awards={awards} />
        )}
        {room.game === "scribble" && room.status === "waiting" && (
          <Rules typing={room.typing} voice={room.voice} />
        )}
        {room.game === "topic" && room.status === "waiting" && <DebateRules />}
        <Leave code={room.code} />
      </div>
    </div>
  );
}

/** A new emote, won in the game that just ended. */
function Unlocked({ emote }: { emote: Special }) {
  const t = useI18n().messages.battle;
  return (
    <div
      role="status"
      className={`relative mt-6 flex items-center gap-4 rounded-sheet border-2 border-accent bg-surface p-4 ${css.stamp}`}
    >
      <Scraps count={24} far={140} />
      <EmoteArt kind={emote} live className="size-24 shrink-0" />
      <p className="min-w-0">
        <span className="block text-sm">{t.newEmote}</span>
        <span className="block font-serif text-section font-medium">
          {t.awards[emote].name}
        </span>
      </p>
    </div>
  );
}

/** The code, and a button that shares it. */
function Invite({ code, main }: { code: string; main: boolean }) {
  const t = useI18n().messages.battle;
  const [note, setNote] = useState("");

  const invite = async () => {
    const url = `${location.origin}/battle/${code}/invite`;
    const text = fill(t.inviteText, { code });
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setNote(t.copied);
      }
    } catch (error) {
      // Closing the share menu is not a problem.
      if (error instanceof Error && error.name === "AbortError") return;
      setNote(t.copyFailed);
    }
  };

  return (
    <div className="mt-8 text-center">
      <div
        className="mx-auto flex w-fit max-w-full -rotate-1 rounded-sheet border-2 border-muted bg-surface"
      >
        <div className="min-w-0 p-4">
          <p className="text-sm font-medium">{t.code}</p>
          <div className="mt-2">
            <CodeTiles code={code} />
          </div>
        </div>
        <div className="grid w-16 shrink-0 place-items-center border-l-2 border-dashed border-muted text-accent">
          <Swords aria-hidden size={32} strokeWidth={1.5} />
        </div>
      </div>
      <Button
        type="button"
        variant={main ? "primary" : "quiet"}
        onClick={invite}
        className="mt-4 w-full"
      >
        {t.invite}
      </Button>
      <p role="status" className="mt-2 text-sm text-muted">
        {note}
      </p>
    </div>
  );
}

function Leave({ code }: { code: string }) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(leave, {});
  return (
    <form action={action} className="mt-8">
      <input type="hidden" name="code" value={code} />
      <Button variant="quiet" disabled={pending} className="w-full">
        {t.leave}
      </Button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
    </form>
  );
}
