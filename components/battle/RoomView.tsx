"use client";

import { Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useState } from "react";
import { leave } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { playerName, type Award, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Chat } from "./Chat";
import { CodeTiles } from "./CodeTiles";
import { EmoteArt } from "./Emote";
import { Finale } from "./Finale";
import { Guessing } from "./Guessing";
import { Moments, Party } from "./Party";
import { PlayerList } from "./PlayerList";
import { EmoteButton, useStickers } from "./Reactions";
import { Quiz } from "./Quiz";
import { Reading, readingOver } from "./Reading";
import { ReadNext, type Shelved } from "./ReadNext";
import { Rematch } from "./Rematch";
import { GuessRules, PartyRules, QuizRules, Rules, StoryRules } from "./Rules";
import { Scribble } from "./Scribble";
import { ShareResult } from "./ShareResult";
import { SoundButton } from "./SoundButton";
import { StartForm, StartNow } from "./StartForm";
import { Telling, WholeStory } from "./Telling";
import { Unlocks } from "./Unlocks";
import { useRoom } from "./useRoom";
import { Versus } from "./Versus";
import { Winner } from "./Winner";

/** One room, from waiting for friends to the winner. */
export function RoomView({
  first,
  library,
  awards,
  user,
}: {
  first: Room;
  library: Shelved[];
  awards: Award[];
  user: string;
}) {
  const { battle: t, auth } = useI18n().messages;
  const { room, offset, lost, refresh } = useRoom(first);
  const { send, layer, hush } = useStickers(room, refresh);
  const playing = room.status === "playing";
  const router = useRouter();
  // A finished game may have unlocked something, so ask for the awards again.
  const finished = room.status === "finished";
  useEffect(() => {
    if (finished) router.refresh();
  }, [finished, router]);
  const alone = room.players.length < 2;
  const host = room.players.find((player) => player.host);
  const canStart =
    !playing &&
    Boolean(host?.me || readingOver(room)) &&
    // Someone who played alone can go again. Others wait for a friend.
    (!alone || finished);
  // Without its database file, only the host can start the next game.
  const canRematch = finished && room.players[0]?.again !== undefined;

  // A game that ends while you watch closes with a curtain.
  const [stage, setStage] = useState<"finale" | "seen">(finished ? "seen" : "finale");
  if (playing && stage !== "finale") setStage("finale");
  const next = useCallback(() => setStage("seen"), []);
  const top = Math.max(...room.players.map((player) => player.score));
  const curtain = finished && top > 0 && stage === "finale";

  const waitingFor =
    alone
      ? finished
        ? ""
        : t.needFriends
      : host && !host.me && !canRematch && !canStart
        ? fill(t.waitingFor, { name: playerName(host, auth.guestName) })
        : "";
  const book = library.find(({ slug }) => slug === room.reading?.book);

  // Every game has a stage of its own, with the scores on it.
  const staged = playing && Boolean(room.round ?? room.party ?? room.quiz ?? room.story ?? room.guess);

  return (
    <div
      // The bottom menu steps aside for a running game.
      data-playing={playing || undefined}
      className={staged ? "" : "lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-16"}
    >
      {layer}
      {curtain && <Finale room={room} onDone={next} />}
      <Unlocks awards={awards} user={user} hold={playing || curtain} />
      {room.status === "waiting" && room.players.length === 2 && <Versus room={room} />}
      <div className="relative min-w-0">
        {playing && !alone && <EmoteButton send={send} hush={hush} awards={awards} playing />}
        {!staged && <SoundButton />}
        {playing && room.round ? (
          <Scribble
            room={room}
            round={room.round}
            library={library}
            offset={offset}
            refresh={refresh}
          />
        ) : playing && room.party ? (
          <Party
            room={room}
            party={room.party}
            offset={offset}
            refresh={refresh}
          />
        ) : playing && room.quiz ? (
          <Quiz
            room={room}
            quiz={room.quiz}
            library={library}
            offset={offset}
            refresh={refresh}
          />
        ) : playing && room.story ? (
          <Telling
            room={room}
            story={room.story}
            offset={offset}
            refresh={refresh}
          />
        ) : playing && room.guess ? (
          <Guessing
            room={room}
            guess={room.guess}
            offset={offset}
            refresh={refresh}
          />
        ) : (
          <>
            {room.status === "finished" ? (
              <Winner key={stage} room={room} />
            ) : room.reading ? (
              <Reading room={room} reading={room.reading} library={library} canStart={canStart} />
            ) : (
              <div className="text-center">
                <div className="mb-2 flex items-end justify-center">
                  <EmoteArt kind="pencil" live className="size-20 lg:size-28" />
                  <EmoteArt kind="lamp" live className="-mx-1 size-24 lg:size-32" />
                  <EmoteArt kind="mug" live className="size-20 lg:size-28" />
                </div>
                <h1 className="font-serif text-title font-medium text-balance">
                  {t.games[room.game].name}
                </h1>
                <p className="mt-2 text-balance text-muted">{t.games[room.game].about}</p>
              </div>
            )}
            {canRematch && <Rematch room={room} refresh={refresh} />}
            {canStart && !canRematch &&
              (room.game === "scribble" ? (
                <StartForm room={room} onStart={refresh} />
              ) : (
                <StartNow room={room} onStart={refresh} />
              ))}
            {!alone && <Chat room={room} refresh={refresh} send={send} hush={hush} awards={awards} />}
            {finished && top > 0 && <ShareResult room={room} />}
            {room.status === "finished" && <Moments room={room} />}
            {room.status === "finished" && <WholeStory room={room} />}
            {room.status === "finished" && (
              <ReadNext library={library} authors={room.authors} />
            )}
            <Invite code={room.code} book={room.reading ? book?.title : undefined} main={!canStart && !canRematch} />
          </>
        )}
        <p role="status" className="min-h-5 text-center text-sm text-muted">
          {lost ? t.reconnecting : playing ? "" : waitingFor}
        </p>
      </div>
      <div className={staged ? "mx-auto max-w-[560px]" : "min-w-0 lg:-mt-8"}>
        {!staged && (
          <div className={playing ? "max-lg:hidden" : ""}>
            <PlayerList room={room} pages={book?.pages} />
          </div>
        )}
        {room.game === "scribble" && room.status === "waiting" && (
          <Rules typing={room.typing} voice={room.voice} />
        )}
        {room.game === "topic" && room.status === "waiting" && <PartyRules />}
        {room.game === "story" && room.status === "waiting" && <StoryRules />}
        {room.game === "guess" && room.status === "waiting" && <GuessRules />}
        {room.game === "book" && room.status === "waiting" && <QuizRules />}
        <Leave code={room.code} />
      </div>
    </div>
  );
}

/** The code, and a button that shares it. */
function Invite({
  code,
  book,
  main,
}: {
  code: string;
  /** The one to read together. */
  book?: string;
  main: boolean;
}) {
  const t = useI18n().messages.battle;
  const [note, setNote] = useState("");

  const invite = async () => {
    const url = `${location.origin}/battle/${code}/invite`;
    const text = fill(book ? t.reading.invite : t.inviteText, { code, book: book ?? "" });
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
