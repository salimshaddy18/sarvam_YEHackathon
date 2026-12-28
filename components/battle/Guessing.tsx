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
  type Guess,
  type Room,
  type Title,
  type Verdict,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill, inLanguage } from "@/lib/i18n/languages";
import stage from "./arena.module.css";
import { ClothBook } from "./ClothBook";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { CountUp } from "./Points";
import { GuessRules } from "./Rules";
import { Magnifier } from "./scenes";
import { play } from "./sound";
import { panel, Play, Stage } from "./Stage";
import { Clock, lastSeconds, useTimeLeft } from "./TimeBar";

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
  const t = messages.battle;
  const { phase, number, of, answer } = guess;
  const left = useTimeLeft(phase === "play" ? guess.endsAt : guess.changesAt, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const me = room.players.find((player) => player.me);
  const won = guess.tries.at(-1)?.points ?? 0;
  const { titles, failed, load } = useTitles();
  const searching = phase === "play" && !guess.done;

  const ready = phase === "ready";
  const wrong = guess.tries.at(-1)?.title;

  return (
    <>
      <Stage
        room={room}
        number={number}
        of={of}
        place="desk"
        title={answer ? answer.title : ready ? t.getReady : t.guess.which}
        shut={ready}
        // Those who found it. The others may still be looking.
        done={
          phase === "play"
            ? room.players.filter((player) => player.done && player.gained > 0).map((player) => player.id)
            : undefined
        }
      >
        {!ready && <Magnifier className="absolute right-10 bottom-0 hidden h-52 rotate-12 xl:block" />}
        {phase === "play" ? (
          <Clock left={left} seconds={guessSeconds} done={guess.done} />
        ) : (
          <p
            role="timer"
            // The book cover already shows the first countdown.
            className={ready ? "sr-only" : "mx-auto mt-3 w-fit rounded-control bg-surface px-3 text-center text-sm tabular-nums"}
          >
            {fill(ready ? t.startsIn : number < of ? t.guess.nextIn : t.resultsIn, { seconds })}
          </p>
        )}
        {ready ? (
          <div aria-hidden className="mt-8 flex justify-center">
            <ClothBook index={2} className="w-40 border-2 border-ink lg:w-48">
              <span
                key={seconds}
                className={`${css.stamp} block font-serif text-display font-medium tabular-nums`}
              >
                {seconds}
              </span>
            </ClothBook>
            <EmoteArt kind="globe" live className="-ml-6 size-24 self-end" />
          </div>
        ) : (
          <Play
            {...(won > 0
              ? { kind: "trophy", mood: "glad", says: t.guess.says.solved }
              : guess.done || phase === "reveal"
                ? { kind: "paper", mood: "sad", says: t.keeper.tough }
                : left !== null && left <= lastSeconds
                  ? { kind: "clock", mood: "tense", says: t.keeper.hurry }
                  : wrong
                    ? { kind: "globe", mood: "sad", says: t.guess.says.wrong }
                    : { kind: "globe", says: t.guess.says.start })}
          >
            {phase === "reveal" && answer && (
              <div className="rise flex items-center justify-center gap-4">
                <div aria-hidden className="shrink-0 -rotate-2">
                  <ClothBook index={number} className="w-28 border-2 border-ink lg:w-40">
                    <span className="line-clamp-5 block px-4 text-center font-serif font-medium text-balance break-words lg:text-section">
                      {answer.title}
                    </span>
                  </ClothBook>
                </div>
                <div className={`min-w-0 text-center ${panel}`}>
                  <p className="text-balance break-words text-muted">{inLanguage(answer.by, language)}</p>
                  <p className={`relative font-serif text-title font-medium text-accent tabular-nums ${css.stamp}`}>
                    {won > 0 && <Scraps count={20} far={120} />}
                    <CountUp to={me?.gained ?? 0} signed />
                  </p>
                  <p>{won > 0 ? t.guess.solved : t.guess.missed}</p>
                </div>
              </div>
            )}

            {searching && <Newest guess={guess} />}
            {phase === "play" &&
              (guess.done ? (
                <div role="status" className={`mt-3 text-center ${panel}`}>
                  <p className="font-serif text-section font-medium text-balance">
                    {won > 0 ? t.guess.solved : t.guess.missed}
                  </p>
                  {won > 0 && (
                    <p className={`relative font-serif text-display font-medium text-accent tabular-nums ${css.stamp}`}>
                      <Scraps count={14} />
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
            <Clues guess={guess} to={searching ? guess.clues.length - 1 : undefined} />
          </Play>
        )}
      </Stage>
      {ready && (
        <div className="mx-auto max-w-[560px]">
          <GuessRules />
        </div>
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

/** What one clue says. */
function Clue({ guess, index }: { guess: Guess; index: number }) {
  const { language, messages } = useI18n();
  const t = messages.battle.guess;
  const clue = guess.clues[index];
  return typeof clue === "string" ? (
    <>
      {t.letters}{" "}
      <span lang="en" className="tracking-widest">
        {clue}
      </span>
    </>
  ) : index === 3 ? (
    fill(t.author, { name: inLanguage(clue, language) })
  ) : (
    inLanguage(clue, language)
  );
}

const Number = ({ index }: { index: number }) => (
  <span
    aria-hidden
    className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-sm font-medium text-on-accent tabular-nums"
  >
    {index + 1}
  </span>
);

/** The clue that just came in. */
function Newest({ guess }: { guess: Guess }) {
  const index = guess.clues.length - 1;
  return (
    <div aria-live="polite" className="mt-4">
      <div key={index} className={`flex items-start gap-3 px-4 py-3 lg:px-6 lg:py-4 ${stage.slip} ${css.deal}`}>
        <Number index={index} />
        <p className="min-w-0 flex-1 font-serif text-section font-medium break-words">
          <Clue guess={guess} index={index} />
        </p>
      </div>
    </div>
  );
}

/** The clues before this one, pinned to a board. */
function Clues({ guess, to }: { guess: Guess; to?: number }) {
  const t = useI18n().messages.battle.guess;
  const clues = guess.clues.slice(0, to);
  if (clues.length === 0) return null;
  return (
    <ol className={`mt-3 grid gap-3 p-3 sm:grid-cols-2 ${stage.cork}`}>
      {clues.map((_, index) => {
        const missed = guess.tries[index];
        return (
          <li key={index} className={`rise flex items-start gap-2 px-3 py-2 ${stage.slip}`}>
            <Number index={index} />
            <div className="min-w-0 flex-1">
              <p className="font-serif break-words">
                <Clue guess={guess} index={index} />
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
    <div className={`mt-3 ${panel}`}>
      <p className="mb-1 text-center text-sm font-medium text-accent">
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
        <ul aria-label={t.results} className="mt-2 max-h-48 divide-y divide-line overflow-y-auto rounded-control border border-line bg-surface">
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
                <span className="block text-sm text-muted">{inLanguage(title.by, language)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="my-1 min-h-5 text-sm text-muted">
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
