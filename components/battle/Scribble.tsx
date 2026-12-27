"use client";

import { Flame, Mic as MicIcon, X } from "lucide-react";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { Cover } from "@/components/library/Cover";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import {
  playerName,
  type Room,
  type Round,
  type Verdict,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { ClothBook } from "./ClothBook";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { prepare, useHost } from "./host";
import { Listening } from "./Listening";
import { PickBooks } from "./PickBooks";
import { CountUp, signedPoints } from "./Points";
import type { Shelved } from "./ReadNext";
import { record } from "./recorder";
import { Rivals } from "./Rivals";
import { RoundCount } from "./RoundCount";
import { Rules } from "./Rules";
import { isMuted, play } from "./sound";
import { TimeBar, useTimeLeft } from "./TimeBar";

/** What the server made of an answer. The text is what it read or heard. */
type Heard = { verdict: Verdict; text: string };

/** The game while it is played: get ready, find the books, see the answers. */
export function Scribble({
  room,
  round,
  library,
  offset,
  refresh,
}: {
  room: Room;
  round: Round;
  library: Shelved[];
  offset: number;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const until = round.phase === "play" ? round.endsAt : round.changesAt;
  const left = useTimeLeft(until, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);

  const { code } = room;
  const { number } = round;
  const answer = useCallback(
    async (said: string | Blob): Promise<Heard> => {
      let body: string | FormData;
      if (typeof said === "string") body = JSON.stringify({ round: number, text: said });
      else {
        body = new FormData();
        body.set("round", String(number));
        body.set("audio", said);
      }
      const heard: Heard = await fetch(`/battle/${code}/answer`, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(8000),
      })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null)
        .then((sent) => sent ?? { verdict: "failed", text: typeof said === "string" ? said : "" });
      if (heard.verdict === "right" || heard.verdict === "wrong") play(heard.verdict);
      refresh();
      return heard;
    },
    [code, number, refresh],
  );
  const mic = useMic(room.voice === true);
  const say = useHost();
  // Those who type may be somewhere quiet, so the host only talks to those who talk.
  const spoken = room.voice === true && mic.way === "talk";
  // The short lines have to come at once, as the clock is running.
  useEffect(() => {
    if (!spoken || isMuted()) return;
    const { wrong, wrongAgain, again, notHeard } = t.hostSays;
    for (const line of [wrong, wrongAgain, again, notHeard])
      prepare(line, language).catch(() => {});
  }, [spoken, t.hostSays, language]);

  return (
    <>
      <div className="text-center">
        <RoundCount number={round.number} of={round.of} />
        <h1
          key={`${round.number}${round.phase === "ready"}`}
          aria-live="polite"
          className={`${css.stamp} mt-2 inline-block border-b-[3px] border-double border-line px-4 pb-2 font-serif text-title font-medium text-balance`}
        >
          {round.author ? round.author[language] : t.getReady}
        </h1>
      </div>
      {round.phase === "ready" && (
        <>
          <div aria-hidden className="mt-6 flex justify-center">
            <ClothBook className="w-40">
              <span
                key={seconds}
                className={`${css.stamp} block font-serif text-display font-medium tabular-nums`}
              >
                {seconds}
              </span>
            </ClothBook>
            <EmoteArt kind="clock" live className="-ml-6 size-24 self-end" />
          </div>
          {room.voice &&
            (mic.way ? (
              <p className="mt-2 text-center text-balance text-muted">
                {mic.way === "talk" ? t.micReady : t.debate.typeReady}
              </p>
            ) : (
              <PickWay mic={mic} />
            ))}
          <Rules typing={room.typing} voice={room.voice} />
        </>
      )}
      {round.phase === "play" ? (
        <>
          <TimeBar
            left={left}
            seconds={room.seconds}
            done={room.typing && round.mine.some((mine) => mine.right)}
          />
          {room.players.length > 1 && <Rivals room={room} />}
          {round.choices ? (
            <PickBooks
              key={round.number}
              round={round}
              choices={round.choices}
              over={left === 0}
              streak={room.players.find((player) => player.me)?.streak}
              send={async (title) => (await answer(title)).verdict}
            />
          ) : (
            <NameBook
              key={round.number}
              round={round}
              offset={offset}
              over={left === 0}
              answer={answer}
              mic={room.voice ? mic : undefined}
              say={say}
            />
          )}
        </>
      ) : (
        <p
          role="timer"
          className={
            // The book cover already shows this countdown.
            round.phase === "ready"
              ? "sr-only"
              : "mt-2 text-center text-muted tabular-nums"
          }
        >
          {fill(
            round.phase === "ready"
              ? t.startsIn
              : round.number < round.of
                ? t.nextIn
                : t.resultsIn,
            { seconds },
          )}
        </p>
      )}
      {round.phase === "reveal" && (
        <Reveal
          room={room}
          round={round}
          library={library}
          say={spoken ? say : undefined}
        />
      )}
    </>
  );
}

/** Say or type one book from memory. The first right one ends the round. */
function NameBook({
  round,
  offset,
  over,
  answer,
  mic,
  say,
}: {
  round: Round;
  offset: number;
  over: boolean;
  answer: (said: string | Blob) => Promise<Heard>;
  /** Only when saying the names. */
  mic?: Mic;
  say: ReturnType<typeof useHost>;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const field = useRef<HTMLFormElement>(null);
  const cut = useRef<(() => void) | null>(null);
  const [heard, setHeard] = useState<Heard>();
  const { endsAt } = round;
  const right = round.mine.find((mine) => mine.right);
  const done = right !== undefined || heard?.verdict === "right";
  const stream = mic?.way === "talk" ? mic.stream : null;
  const talking = stream !== null && !over && !done;
  const speaking = useRef(false);

  /** The host answers out loud what the screen says. */
  const react = useEffectEvent(({ verdict, text }: Heard) => {
    if (verdict === "right") return say(fill(t.hostSays.right, { book: text }), language);
    if (verdict === "late") return;
    const wrongs = round.mine.filter((mine) => !mine.right).length;
    const line = !text
      ? "notHeard"
      : verdict === "again"
        ? "again"
        : wrongs % 2
          ? "wrongAgain"
          : "wrong";
    // Never over their next guess, or once the time is up.
    const skip = () => speaking.current || Date.now() + offset >= endsAt;
    if (!skip()) say(t.hostSays[line], language, { mic: stream, skip });
  });

  useEffect(() => {
    if (!talking || !stream) return;
    const stop = record(stream, async (audio) => {
      const result = await answer(audio);
      setHeard(result);
      react(result);
    });
    cut.current = stop.cut;
    return () => void stop();
  }, [talking, stream, answer]);

  const send = useCallback(async () => {
    const input = field.current?.elements.namedItem("book");
    if (!(input instanceof HTMLInputElement)) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    const result = await answer(text);
    // Give it back to try again, unless they are typing the next one.
    if (result.verdict === "failed" && !input.value) input.value = text;
    setHeard(result);
  }, [answer]);

  // Send whatever is half typed when the time runs out.
  useEffect(() => {
    const timer = setTimeout(send, endsAt - Date.now() - offset);
    return () => clearTimeout(timer);
  }, [send, endsAt, offset]);

  if (done)
    return (
      <div role="status" className="mt-6 text-center">
        <EmoteArt kind="mug" live className="size-24" />
        <p className="font-serif text-section font-medium text-balance break-words">
          {fill(t.verdicts.right, { book: right?.text ?? heard?.text ?? "" })}
        </p>
        {right && (
          <p className={`mt-1 font-serif text-title font-medium text-accent tabular-nums ${css.stamp}`}>
            <CountUp to={right.points} signed />
          </p>
        )}
      </div>
    );

  return (
    <>
      {mic && !mic.way ? (
        <PickWay mic={mic} />
      ) : stream ? (
        <>
          <Listening stream={stream} onPause={() => cut.current?.()} talking={speaking}>
            {t.nameBook}
          </Listening>
          <Button type="button" onClick={() => cut.current?.()} disabled={over} className="mt-4 w-full">
            {t.saidIt}
          </Button>
        </>
      ) : (
        <form
          ref={field}
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="mt-6"
        >
          <TextField
            name="book"
            label={t.nameBook}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={80}
            readOnly={over}
          />
          <Button disabled={over} className="mt-4 w-full">
            {t.add}
          </Button>
        </form>
      )}
      <p role="status" className="mt-2 min-h-5 text-sm break-words text-muted">
        {heard &&
          fill(heard.text ? t.verdicts[heard.verdict] : t.notHeard, { book: heard.text })}
      </p>
      <ul aria-label={t.yourAnswers} className="mt-2 flex flex-wrap gap-2">
        {round.mine.toReversed().map((mine, index) => (
          <li
            key={round.mine.length - index}
            className="rise flex min-w-0 items-center gap-1 rounded-control border border-line px-2 py-1 text-sm text-muted"
          >
            <X
              role="img"
              aria-label={t.notCorrect}
              size={16}
              strokeWidth={1.5}
              className="shrink-0"
            />
            <span className="min-w-0 break-words">{mine.text}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** How someone answers when saying the names. They can always type instead. */
type Mic = {
  way: "talk" | "type" | null;
  stream: MediaStream | null;
  refused: boolean;
  talk: () => void;
  type: () => void;
};

function useMic(wanted: boolean): Mic {
  const [way, setWay] = useState<Mic["way"]>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [refused, setRefused] = useState(false);

  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => void (here.current = false);
  }, []);

  const talk = useCallback(async () => {
    setRefused(false);
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ audio: true });
      // They may have left before they said yes.
      if (!here.current) return opened.getTracks().forEach((track) => track.stop());
      setStream(opened);
      setWay("talk");
    } catch {
      setRefused(true);
    }
  }, []);

  // Turn it on without asking if they allowed it before.
  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then(({ state }) => {
        if (!gone && state === "granted") talk();
      })
      // Some browsers cannot tell. Then there is the button.
      .catch(() => {});
    return () => void (gone = true);
  }, [wanted, talk]);

  // Leaving the game turns the microphone off.
  useEffect(
    () => () => stream?.getTracks().forEach((track) => track.stop()),
    [stream],
  );
  return { way, stream, refused, talk, type: () => setWay("type") };
}

function PickWay({ mic }: { mic: Mic }) {
  const t = useI18n().messages.battle.debate;
  return (
    <div className="mt-6">
      <div className="grid gap-2 sm:grid-cols-2">
        <Button type="button" onClick={mic.talk} className="gap-2">
          <MicIcon aria-hidden size={20} strokeWidth={1.5} />
          {t.useMic}
        </Button>
        <Button type="button" variant="quiet" onClick={mic.type}>
          {t.typeInstead}
        </Button>
      </div>
      <p role="alert" className="mt-2 text-center text-sm text-danger">
        {mic.refused && t.allowMic}
      </p>
    </div>
  );
}

function Reveal({
  room,
  round,
  library,
  say,
}: {
  room: Room;
  round: Round;
  library: Shelved[];
  /** Only when the host talks to them. */
  say?: ReturnType<typeof useHost>;
}) {
  const { language, messages } = useI18n();
  const { battle: t, auth } = messages;
  // Whoever got it right has just heard so. The others hear a book they could have said.
  const tell = useEffectEvent(() => {
    const book = round.missed[0] ?? round.named[0]?.title;
    if (book && !round.mine.some((mine) => mine.right))
      say?.(fill(t.hostSays.missed, { book }), language);
  });
  useEffect(() => tell(), []);
  const nameOf = (id: string) => {
    const player = room.players.find((other) => other.id === id);
    return player ? [player.me ? t.you : playerName(player, auth.guestName)] : [];
  };

  const me = room.players.find((player) => player.me);
  const shelved = library.find((book) => book.by === round.author?.en);
  const [before, after] = t.gained.split("{points}");

  return (
    <div className="rise mt-6">
      <div className="mb-6 text-center">
        <p className={`relative font-serif text-title font-medium text-accent tabular-nums ${css.stamp}`}>
          {me?.perfect && <Scraps count={20} far={120} />}
          {before}
          <CountUp to={me?.gained ?? 0} signed />
          {after}
        </p>
        {(me?.bonus ?? 0) > 0 && (
          <p className={`mt-2 ${css.stamp}`}>
            <span className="inline-flex items-center gap-1 rounded-full bg-highlight px-3 py-1 text-sm font-medium text-ink">
              <Flame aria-hidden size={16} strokeWidth={1.5} />
              {fill(t.rowBonus, { points: signedPoints(me!.bonus!, language) })}
            </span>
          </p>
        )}
        {me?.perfect && (
          <p className={`mt-2 ${css.stamp}`}>
            <span className="inline-block -rotate-2 bg-highlight px-3 py-1 font-medium text-ink">
              {t.perfect}
            </span>
          </p>
        )}
      </div>
      {round.named.length === 0 ? (
        <p className="text-center">{t.noneNamed}</p>
      ) : (
        <ul className="divide-y divide-line">
          {round.named.map(({ title, by }) => (
            <li key={title} className="py-2">
              <p className="font-serif font-medium" lang="en">
                {title}
              </p>
              <p className="text-sm text-muted">
                {by.flatMap(nameOf).join(", ")}
              </p>
            </li>
          ))}
        </ul>
      )}
      {round.missed.length > 0 && (
        <p className="mt-4 text-sm text-muted">
          {round.choices ? t.nobodyFound : t.missed}{" "}
          <span lang="en" className="text-ink">
            {round.missed.join(" · ")}
          </span>
        </p>
      )}
      {shelved && (
        <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
          <div className="w-12 shrink-0">
            <Cover book={shelved} />
          </div>
          <p className="min-w-0">{fill(t.inLibrary, { book: shelved.title })}</p>
        </div>
      )}
    </div>
  );
}
