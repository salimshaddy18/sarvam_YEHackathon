"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import {
  findTitles,
  guessClues,
  guessSeconds,
  guessWorth,
  playerName,
  type Guess,
  type Room,
  type Title,
  type Verdict,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { ClothBook } from "./ClothBook";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { CountUp } from "./Points";
import { RoundCount } from "./RoundCount";
import { GuessRules } from "./Rules";
import { play } from "./sound";
import { TimeBar, useTimeLeft } from "./TimeBar";

/** Guess the Book while it is played: read a clue, search, or open the next. */
export function Guessing({
  room,
  guess,
  offset,
  refresh,
}: {
  room: Room;
  guess: Guess;
  offset: number;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const { battle: t, auth } = messages;
  const { phase, number, of, answer } = guess;
  const left = useTimeLeft(phase === "play" ? guess.endsAt : guess.changesAt, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const me = room.players.find((player) => player.me);
  const won = guess.tries.at(-1)?.points ?? 0;
  const { titles, failed, load } = useTitles();
  const searching = phase === "play" && !guess.done;

  return (
    <>
      <div className="text-center">
        <RoundCount number={number} of={of} />
        <h1
          key={`${number}${phase}`}
          aria-live="polite"
          className={`${css.stamp} mt-2 font-serif text-title font-medium text-balance break-words`}
        >
          {answer ? (
            <span lang="en">{answer.title}</span>
          ) : phase === "ready" ? (
            t.getReady
          ) : (
            t.guess.which
          )}
        </h1>
        {answer && <p className="mt-1 text-muted">{answer.by[language]}</p>}
      </div>

      {phase === "ready" && (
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
            <EmoteArt kind="globe" live className="-ml-6 size-24 self-end" />
          </div>
          <GuessRules />
        </>
      )}

      {phase === "play" ? (
        <TimeBar left={left} seconds={guessSeconds} done={guess.done} />
      ) : (
        <p
          role="timer"
          className={
            phase === "ready" ? "sr-only" : "mt-2 text-center text-muted tabular-nums"
          }
        >
          {fill(
            phase === "ready" ? t.startsIn : number < of ? t.guess.nextIn : t.resultsIn,
            { seconds },
          )}
        </p>
      )}

      {phase === "play" && room.players.length > 1 && (
        <ul
          aria-label={t.rivals}
          className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2"
        >
          {room.players.map(
            (player, seat) =>
              !player.me && (
                <li key={player.id} className="flex min-w-0 items-center gap-2">
                  <Avatar seat={seat} />
                  <span className="min-w-0 text-sm">
                    <span className="block max-w-24 truncate">
                      {playerName(player, auth.guestName)}
                    </span>
                    <span className="block font-medium">
                      {!player.done
                        ? fill(t.guess.onClue, { clue: player.clues ?? 1 })
                        : player.gained > 0
                          ? t.guess.solved
                          : t.guess.out}
                    </span>
                  </span>
                </li>
              ),
          )}
        </ul>
      )}

      {phase === "reveal" && (
        <div className="rise mt-6 text-center">
          <p className={`relative font-serif text-title font-medium text-accent tabular-nums ${css.stamp}`}>
            {won > 0 && <Scraps count={20} far={120} />}
            <CountUp to={me?.gained ?? 0} signed />
          </p>
          <p className="text-muted">{won > 0 ? t.guess.solved : t.guess.missed}</p>
        </div>
      )}

      {searching && <Clues guess={guess} from={guess.clues.length - 1} />}

      {phase === "play" &&
        (guess.done ? (
          <div role="status" className="mt-6 text-center">
            <EmoteArt kind={won > 0 ? "mug" : "paper"} live className="size-24" />
            <p className="font-serif text-section font-medium text-balance">
              {won > 0 ? t.guess.solved : t.guess.missed}
            </p>
            {won > 0 && (
              <p className={`mt-1 font-serif text-title font-medium text-accent tabular-nums ${css.stamp}`}>
                <CountUp to={won} signed />
              </p>
            )}
          </div>
        ) : (
          <Search
            key={number}
            code={room.code}
            guess={guess}
            over={left === 0}
            titles={titles}
            failed={failed}
            retry={load}
            refresh={refresh}
          />
        ))}

      {/* Earlier clues come last, so the search never slides out of reach. */}
      {phase !== "ready" && (
        <Clues guess={guess} to={searching ? guess.clues.length - 1 : undefined} />
      )}
    </>
  );
}

/** The list to search in. It loads during the countdown. */
function useTitles() {
  const [titles, setTitles] = useState<Title[]>([]);
  const [failed, setFailed] = useState(false);
  const load = useCallback(
    () =>
      fetch("/battle/titles")
        .then((response) => (response.ok ? response.json() : Promise.reject()))
        .then(
          (all: Title[]) => {
            setTitles(all);
            setFailed(false);
          },
          () => setFailed(true),
        ),
    [],
  );
  useEffect(() => void load(), [load]);
  return { titles, failed, load };
}

/** Some of the clues opened so far. On its own, the newest one is large. */
function Clues({ guess, from = 0, to }: { guess: Guess; from?: number; to?: number }) {
  const { language, messages } = useI18n();
  const t = messages.battle.guess;
  const clues = guess.clues.slice(from, to);
  if (clues.length === 0) return null;
  return (
    <ol
      aria-live={guess.phase === "play" && to === undefined ? "polite" : undefined}
      start={from + 1}
      className="mt-6 divide-y divide-line"
    >
      {clues.map((clue, at) => {
        const index = from + at;
        const missed = guess.tries[index];
        const newest = guess.phase === "play" && index === guess.clues.length - 1;
        return (
          <li key={index} className="rise flex items-start gap-3 py-3">
            <span className="w-4 shrink-0 text-sm leading-7 text-muted tabular-nums">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={`font-serif break-words ${newest ? "text-section font-medium" : ""}`}
              >
                {typeof clue === "string" ? (
                  <>
                    {t.letters}{" "}
                    <span lang="en" className="tracking-widest">
                      {clue}
                    </span>
                  </>
                ) : index === 3 ? (
                  fill(t.author, { name: clue[language] })
                ) : (
                  clue[language]
                )}
              </p>
              {missed && missed.points === 0 && (
                <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                  <X aria-hidden size={16} strokeWidth={1.5} className="shrink-0" />
                  <span className="min-w-0 break-words">
                    {missed.title ? fill(t.notThis, { book: missed.title }) : t.skipped}
                  </span>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Search({
  code,
  guess,
  over,
  titles,
  failed,
  retry,
  refresh,
}: {
  code: string;
  guess: Guess;
  over: boolean;
  titles: Title[];
  failed: boolean;
  retry: () => void;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const { battle } = messages;
  const t = battle.guess;
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const [lost, setLost] = useState(false);
  const clues = guess.clues.length;
  const last = guess.number === guess.of;
  const found = findTitles(titles, typed);
  const tried = guess.tries.map((past) => past.title);

  const send = async (title: number | null) => {
    if (sending || over) return;
    setSending(true);
    const verdict: Verdict = await fetch(`/battle/${code}/guess`, {
      method: "POST",
      body: JSON.stringify({ round: guess.number, clues, title }),
      signal: AbortSignal.timeout(8000),
    }).then(
      async (response) => (response.ok ? (await response.json()).verdict : "failed"),
      () => "failed",
    );
    setLost(verdict === "failed");
    if (verdict === "right" || (verdict === "wrong" && title !== null)) play(verdict);
    if (verdict !== "failed") setTyped("");
    setSending(false);
    refresh();
  };

  return (
    <div className="mt-4">
      <p className="mb-4 text-center text-sm font-medium text-accent">
        {fill(t.worth, { points: guessWorth(clues, last) })}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (found.length === 1) send(found[0].id);
        }}
      >
        <TextField
          name="book"
          label={t.search}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={80}
          readOnly={over}
        />
      </form>
      {found.length > 0 && (
        <ul aria-label={t.results} className="mt-2 max-h-64 divide-y divide-line overflow-y-auto rounded-control border border-line bg-surface">
          {found.map((title) => (
            <li key={title.id}>
              <button
                type="button"
                disabled={sending || over || tried.includes(title.title)}
                onClick={() => send(title.id)}
                className="block min-h-12 w-full cursor-pointer px-4 py-2 text-left disabled:cursor-default disabled:text-muted"
              >
                <span lang="en" className="block font-serif font-medium break-words">
                  {title.title}
                </span>
                <span className="block text-sm text-muted">{title.by[language]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2 min-h-5 text-sm text-muted">
        {lost ? t.notSent : typed.trim() && titles.length > 0 && found.length === 0 ? t.noMatch : ""}
      </p>
      {failed && (
        <Button type="button" variant="quiet" onClick={retry} className="mb-2 w-full">
          {t.loadAgain}
        </Button>
      )}
      <Button
        type="button"
        variant="quiet"
        onClick={() => send(null)}
        disabled={sending || over}
        className="w-full"
      >
        {clues < guessClues ? t.nextClue : t.giveUp}
      </Button>
    </div>
  );
}
