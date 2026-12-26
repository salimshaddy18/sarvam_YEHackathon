"use client";

import { Check, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Cover } from "@/components/library/Cover";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import {
  playerName,
  type Award,
  type Room,
  type Round,
  type Verdict,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { ClothBook } from "./ClothBook";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { PickBooks } from "./PickBooks";
import { CountUp } from "./Points";
import type { Shelved } from "./ReadNext";
import { EmoteTray, PhraseRow, type SendSticker } from "./Reactions";
import { Rivals } from "./Rivals";
import { Rules } from "./Rules";
import { play } from "./sound";

/** Milliseconds until a moment on the server's clock. Never below zero. */
function useTimeLeft(until: number, offset: number) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, until - Date.now() - offset));
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 100);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [until, offset]);
  return left;
}

/** The game while it is played: get ready, find the books, see the answers. */
export function Scribble({
  room,
  round,
  library,
  offset,
  refresh,
  react,
  awards,
}: {
  room: Room;
  round: Round;
  library: Shelved[];
  offset: number;
  refresh: () => void;
  /** Sends a sticker. Missing when nobody else is here. */
  react?: SendSticker;
  awards: Award[];
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const until = round.phase === "play" ? round.endsAt : round.changesAt;
  const left = useTimeLeft(until, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);

  const lastSeconds = round.phase === "play" && Number(seconds) <= 3;
  useEffect(() => {
    if (lastSeconds && Number(seconds) > 0) play("tick");
  }, [lastSeconds, seconds]);

  const { code } = room;
  const { number } = round;
  const post = useCallback(
    async (text: string): Promise<Verdict> => {
      const verdict: Verdict = await fetch(`/battle/${code}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ round: number, text }),
        signal: AbortSignal.timeout(8000),
      }).then(
        async (response) =>
          response.ok ? (await response.json()).verdict : "failed",
        () => "failed",
      );
      if (verdict === "right" || verdict === "wrong") play(verdict);
      refresh();
      return verdict;
    },
    [code, number, refresh],
  );

  return (
    <>
      <div className="text-center">
        <div aria-hidden className="mx-auto mb-4 flex max-w-40 gap-1">
          {Array.from({ length: round.of }, (_, index) => (
            <span
              key={index}
              className={`h-1 flex-1 rounded-full ${index < round.number ? "bg-accent" : "bg-line"}`}
            />
          ))}
        </div>
        <p className="text-sm text-muted">
          {fill(t.roundOf, { round: round.number, rounds: round.of })}
        </p>
        {/* The last round counts double. */}
        {round.number === round.of && (
          <p className={`mt-2 ${css.stamp}`}>
            <span className="inline-block -rotate-2 bg-highlight px-3 py-1 font-serif text-section font-medium text-ink">
              {t.double}
            </span>
          </p>
        )}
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
            <EmoteArt kind="fire" live className="-ml-6 size-24 self-end" />
          </div>
          <Rules typing={room.typing} />
        </>
      )}
      {round.phase === "play" ? (
        <>
          <div className="mt-4 flex items-center gap-4">
            <div
              aria-hidden
              // The bar trembles as the last seconds go by.
              key={lastSeconds ? seconds : ""}
              className={`h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-line ${lastSeconds && left ? css.shake : ""}`}
            >
              <div
                className="h-full origin-left bg-accent"
                style={{
                  transform: `scaleX(${Math.min(1, (left ?? 0) / (room.seconds * 1000))})`,
                }}
              />
            </div>
            <p
              role="timer"
              className="min-w-8 shrink-0 text-right font-serif text-section font-medium tabular-nums lg:text-title"
            >
              {/* The last three seconds each arrive on their own. */}
              <span
                key={left !== null && left <= 3000 ? seconds : ""}
                className={`inline-block ${left !== null && left <= 3000 ? css.stamp : ""}`}
              >
                {left === 0 ? t.timeUp : seconds}
              </span>
            </p>
          </div>
          {react && <Rivals room={room} />}
          {round.choices ? (
            <PickBooks
              key={round.number}
              round={round}
              choices={round.choices}
              over={left === 0}
              send={post}
            >
              {react && <Tray send={react} awards={awards} />}
            </PickBooks>
          ) : (
            <TypeBooks
              key={round.number}
              round={round}
              offset={offset}
              over={left === 0}
              post={post}
            />
          )}
          {react && !round.choices && <Tray send={react} awards={awards} />}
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
          react={react}
          awards={awards}
        />
      )}
    </>
  );
}

const Tray = (props: { send: SendSticker; awards: Award[] }) => (
  <div className="mx-auto mt-2 max-w-96">
    <EmoteTray {...props} />
  </div>
);

/** Type the names from memory, as many as you can. */
function TypeBooks({
  round,
  offset,
  over,
  post,
}: {
  round: Round;
  offset: number;
  over: boolean;
  post: (text: string) => Promise<Verdict>;
}) {
  const t = useI18n().messages.battle;
  const field = useRef<HTMLFormElement>(null);
  const [verdict, setVerdict] = useState<{ of: Verdict; text: string }>();
  const { endsAt } = round;

  const send = useCallback(async () => {
    const input = field.current?.elements.namedItem("book");
    if (!(input instanceof HTMLInputElement)) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    const result = await post(text);
    // Give it back to try again, unless they are typing the next one.
    if (result === "failed" && !input.value) input.value = text;
    setVerdict({ of: result, text });
  }, [post]);

  // Send whatever is half typed when the time runs out.
  useEffect(() => {
    const timer = setTimeout(send, endsAt - Date.now() - offset);
    return () => clearTimeout(timer);
  }, [send, endsAt, offset]);

  return (
    <>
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
      <p role="status" className="mt-2 min-h-5 text-sm text-muted">
        {verdict && fill(t.verdicts[verdict.of], { book: verdict.text })}
      </p>
      <ul aria-label={t.yourAnswers} className="mt-2 flex flex-wrap gap-2">
        {round.mine.toReversed().map((answer, index) => {
          const Icon = answer.right ? Check : X;
          return (
            <li
              key={round.mine.length - index}
              className={`rise flex min-w-0 items-center gap-1 rounded-control border px-2 py-1 text-sm ${answer.right ? "border-accent text-accent" : "border-line text-muted"}`}
            >
              <Icon
                role="img"
                aria-label={answer.right ? t.correct : t.notCorrect}
                size={16}
                strokeWidth={1.5}
                className="shrink-0"
              />
              <span className="min-w-0 break-words">{answer.text}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Reveal({
  room,
  round,
  library,
  react,
  awards,
}: {
  room: Room;
  round: Round;
  library: Shelved[];
  react?: SendSticker;
  awards: Award[];
}) {
  const { battle: t, auth } = useI18n().messages;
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
        {me?.perfect && (
          <p className={`mt-2 ${css.stamp}`}>
            <span className="inline-block -rotate-2 bg-highlight px-3 py-1 font-medium text-ink">
              {t.perfect}
            </span>
          </p>
        )}
        {react && (
          <>
            <Tray send={react} awards={awards} />
            <PhraseRow send={react} />
          </>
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
