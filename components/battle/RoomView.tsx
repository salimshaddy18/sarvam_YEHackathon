"use client";

import { Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useState } from "react";
import { leave } from "@/app/(app)/battle/actions";
import { Button, buttonStyle } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Sheet } from "@/components/ui/Sheet";
import { playerName, type Award, type Game, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import { fill } from "@/lib/i18n/languages";
import { Chat } from "./Chat";
import { CodeTiles } from "./CodeTiles";
import { Finale } from "./Finale";
import { Lobby, useChoice } from "./Games";
import { InviteFriends } from "./InviteFriends";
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
  solo = false,
}: {
  first: Room;
  library: Shelved[];
  awards: Award[];
  user: string;
  /** They chose to play alone. */
  solo?: boolean;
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
  const waiting = room.status === "waiting";
  const choice = useChoice(room, refresh);
  const alone = room.players.length < 2;
  // They can change their mind either way until a friend is here.
  const [single, setSingle] = useState(solo || (finished && alone));
  const lonely = alone && single;
  const goSingle = (on: boolean) => {
    setSingle(on);
    // A reload keeps what they chose.
    history.replaceState(null, "", on ? "?alone" : location.pathname);
  };
  const host = room.players.find((player) => player.host);
  const canStart =
    !playing &&
    Boolean(host?.me || readingOver(room)) &&
    (!alone || single || finished);
  // Without its database file, only the host can start the next game.
  const canRematch = finished && room.players[0]?.again !== undefined;

  // A game that ends while you watch closes with a curtain.
  const [stage, setStage] = useState<"finale" | "seen">(finished ? "seen" : "finale");
  if (playing && stage !== "finale") setStage("finale");
  const next = useCallback(() => setStage("seen"), []);
  const top = Math.max(...room.players.map((player) => player.score));
  const curtain = finished && top > 0 && stage === "finale";

  // The last story stays until the next game starts, even if the host has
  // chosen another one. Someone may still be reading or saving it.
  const [told, setTold] = useState<Room | null>(null);
  if (playing ? told : finished && room.story && told !== room) setTold(playing ? null : room);

  const waitingFor =
    alone
      ? finished || single
        ? ""
        : t.needFriends
      : host && !host.me && !canRematch && !canStart
        ? fill(t.waitingFor, { name: playerName(host, auth.guestName) })
        : "";
  const book = library.find(({ slug }) => slug === room.reading?.book);

  const starter =
    canStart &&
    (room.game === "scribble" ? (
      <StartForm room={room} onStart={refresh} />
    ) : (
      // Each game starts in its own way, so it is a new form for each one.
      <StartNow key={room.game} room={room} onStart={refresh} />
    ));
  const invite = (
    <Invite room={room} book={room.reading ? book?.title : undefined} main={!canStart && !canRematch} />
  );

  const status = (
    <p role="status" className="mt-2 min-h-5 text-center text-sm text-balance text-muted">
      {lost ? t.reconnecting : playing ? "" : waitingFor}
    </p>
  );

  // Every game has a stage of its own, with the scores on it.
  const staged = playing && Boolean(room.round ?? room.party ?? room.quiz ?? room.story ?? room.guess);

  return (
    <div
      // The bottom menu steps aside for a running game.
      data-playing={playing || undefined}
      className={staged ? "" : "lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-x-12"}
    >
      {layer}
      {curtain && <Finale room={room} onDone={next} />}
      <Unlocks awards={awards} user={user} hold={playing || curtain} />
      {waiting && room.players.length === 2 && <Versus room={room} />}
      {waiting ? (
        <>
          <div className="min-w-0">
            <Lobby room={room} library={library} choice={choice} alone={lonely} />
          </div>
          {/* Everything about starting, in the order you need it. */}
          <div className="min-w-0 max-lg:mt-6 lg:*:first:mt-0">
            {choice.settled && room.reading && (
              <Reading room={room} reading={room.reading} library={library} canStart={canStart} alone={lonely} />
            )}
            {choice.settled && starter}
            {alone && !lonely && invite}
            {status}
            {/* Someone who came to play alone is not asked for friends. */}
            {alone && host?.me && !(solo && single) && (
              <button
                type="button"
                onClick={() => goSingle(!single)}
                className="mx-auto flex min-h-11 cursor-pointer items-center font-medium text-accent underline underline-offset-4"
              >
                {single ? t.invite : t.arena.alone}
              </button>
            )}
            {!lonely && <PlayerList room={room} pages={book?.pages} />}
            {!alone && <Chat room={room} refresh={refresh} send={send} hush={hush} awards={awards} />}
            {!alone && invite}
            {/* The last story, while someone may still be reading it. */}
            {told && <WholeStory room={told} />}
            <Scoring game={choice.game} room={room} alone={lonely} />
            <Leave code={room.code} />
          </div>
        </>
      ) : (
        <>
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
                {finished && <Winner key={stage} room={room} />}
                {canRematch && <Rematch room={room} refresh={refresh} />}
                {finished && !canRematch && starter}
                {told && <WholeStory room={told} />}
                {host?.me && finished && <Lobby room={room} library={library} choice={choice} alone={lonely} />}
                {!alone && <Chat room={room} refresh={refresh} send={send} hush={hush} awards={awards} />}
                {finished && top > 0 && <ShareResult room={room} />}
                {room.status === "finished" && <Moments room={room} />}
                {room.status === "finished" && (
                  <ReadNext library={library} authors={room.authors} />
                )}
              </>
            )}
            {status}
          </div>
          <div className={staged ? "mx-auto max-w-[560px]" : "min-w-0 lg:-mt-8"}>
            {!staged && (
              <div className={playing ? "max-lg:hidden" : ""}>
                <PlayerList room={room} pages={book?.pages} />
              </div>
            )}
            {finished && !lonely && invite}
            <Leave code={room.code} playing={playing} />
          </div>
        </>
      )}
    </div>
  );
}

/** Where the points come from in the game that is chosen. */
function Scoring({ game, room, alone }: { game: Game; room: Room; alone: boolean }) {
  if (game === "scribble") return <Rules typing={room.typing} voice={room.voice} />;
  if (game === "guess") return <GuessRules />;
  if (game === "book") return <QuizRules alone={alone} />;
  // Without friends nobody votes or catches a word. The line under the stage says it all.
  if (alone) return null;
  return game === "topic" ? <PartyRules /> : <StoryRules />;
}

/** The code, and a button that shares it. */
function Invite({
  room,
  book,
  main,
}: {
  room: Room;
  /** The one to read together. */
  book?: string;
  main: boolean;
}) {
  const { battle: t, reader } = useI18n().messages;
  const { code } = room;
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);

  const share = async () => {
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
        onClick={() => {
          setNote("");
          setOpen(true);
        }}
        className="mt-4 w-full"
      >
        {t.invite}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.invite} closeLabel={reader.closeSheet}>
        {open && (
          <div className="text-left">
            <InviteFriends room={room} />
            <p className="mt-8 font-medium">{t.friends.others}</p>
            <Button type="button" variant="quiet" onClick={share} className="mt-3 w-full">
              {t.friends.share}
            </Button>
            <p role="status" className="mt-2 text-sm text-muted">
              {note}
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}

const leaveSteadily = steady(leave, () => ({ error: "failed" }));

/** In the middle of a game it asks first: nobody can come back into it. */
function Leave({ code, playing = false }: { code: string; playing?: boolean }) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(leaveSteadily, {});
  if (playing)
    return (
      <div className="mt-8">
        <ConfirmButton
          label={t.leave}
          text={t.leaveAsk}
          keep={t.stay}
          onYes={async () => {
            const form = new FormData();
            form.set("code", code);
            return !(await leave({}, form)).error;
          }}
          className={`w-full ${buttonStyle("quiet")}`}
        />
      </div>
    );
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
