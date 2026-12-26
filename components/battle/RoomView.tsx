"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { leave } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { playerName, type Award, type Room, type Special } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Chat } from "./Chat";
import { CodeTiles } from "./CodeTiles";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { PlayerList } from "./PlayerList";
import { EmoteTray, PhraseRow, useStickers } from "./Reactions";
import { ReadNext, type Shelved } from "./ReadNext";
import { Rules } from "./Rules";
import { Scribble } from "./Scribble";
import { SoundButton } from "./SoundButton";
import { StartForm } from "./StartForm";
import { useRoom } from "./useRoom";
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
    room.game === "scribble" &&
    !playing &&
    Boolean(host?.me) &&
    // Someone who played alone can go again. Others wait for a friend.
    (!alone || room.status === "finished");

  const waitingFor =
    room.game !== "scribble"
      ? t.notReady
      : alone
        ? room.status === "finished"
          ? ""
          : t.needFriends
        : host && !host.me
          ? fill(t.waitingFor, { name: playerName(host, auth.guestName) })
          : "";

  return (
    <div className="lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-16">
      {layer}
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
        ) : (
          <>
            {room.status === "finished" ? (
              <>
                <Winner room={room} />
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
            {canStart && <StartForm room={room} onStart={refresh} />}
            {room.status === "finished" && (
              <ReadNext library={library} authors={room.authors} />
            )}
            <Invite code={room.code} main={!canStart} />
          </>
        )}
        <p role="status" className="min-h-5 text-center text-sm text-muted">
          {lost ? t.reconnecting : playing ? "" : waitingFor}
        </p>
      </div>
      <div className="min-w-0 lg:-mt-8">
        <PlayerList room={room} />
        {/* After a game alone there is nobody to talk to. */}
        {!playing && !(alone && room.status === "finished") && (
          <Chat room={room} refresh={refresh} sticker={send} awards={awards} />
        )}
        {room.game === "scribble" && room.status === "waiting" && (
          <Rules typing={room.typing} />
        )}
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
      className={`relative mt-6 flex items-center gap-4 rounded-sheet border-2 border-ink bg-highlight p-4 text-ink ${css.stamp}`}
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
      <p className="text-sm text-muted">{t.code}</p>
      <div className="mt-2">
        <CodeTiles code={code} />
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
