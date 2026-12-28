"use client";

import { Check, X } from "lucide-react";
import { useEffect, useState, type ComponentProps, type CSSProperties } from "react";
import { FrameArt } from "@/components/card/CoverArt";
import { rowPoints, type Round, type Verdict } from "@/lib/battle/shared";
import { frames } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import stage from "./arena.module.css";
import { clothOf } from "./ClothBook";
import { Scraps } from "./Emote";
import css from "./fun.module.css";
import { signedPoints } from "./Points";
import { Landing, Play } from "./Stage";

/** A bookcase with eight books. Tap the four that this author wrote. They fly
 * onto your pile, and the others stay where they are. */
export function PickBooks({
  round,
  choices,
  over,
  last,
  streak,
  send,
}: {
  round: Round;
  choices: string[];
  over: boolean;
  /** Only seconds left. */
  last: boolean;
  /** Right answers in a row, from earlier rounds too. */
  streak?: number;
  send: (text: string) => Promise<Verdict>;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const [picked, setPicked] = useState<Record<string, Verdict | "sending">>({});
  const [note, setNote] = useState<{ text: string; verdict: Verdict }>();
  // The keeper talks about an answer for a moment, then about the game again.
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setFresh(false), 1800);
    return () => clearTimeout(timer);
  }, [note]);

  const saved = (title: string) =>
    round.mine.find((answer) => answer.text === title);
  const stateOf = (title: string) => {
    const answer = saved(title);
    return answer ? (answer.right ? "right" : "wrong") : picked[title];
  };
  const age = (title: string) => {
    const at = round.mine.findIndex((answer) => answer.text === title);
    return at < 0 ? choices.length : at;
  };
  const pile = choices
    .filter((title) => stateOf(title) === "right")
    .toSorted((a, b) => age(a) - age(b));
  const found = pile.length;
  // Without it, only this round counts.
  const row = streak ?? round.mine.length - 1 - round.mine.findLastIndex((a) => !a.right);
  const done = over || found === 4;

  const pick = async (title: string) => {
    setPicked((now) => ({ ...now, [title]: "sending" }));
    const verdict = await send(title);
    setPicked((now) => ({ ...now, [title]: verdict }));
    const text = verdict === "wrong" ? t.verdicts.notTheirs : t.verdicts[verdict];
    setNote({ text: fill(text, { book: title }), verdict });
    setFresh(true);
  };

  const { keeper } = t;
  const verdict = fresh ? note?.verdict : undefined;
  const scene: Omit<ComponentProps<typeof Play>, "children"> =
    found === 4
      ? { kind: "trophy", mood: "glad", says: keeper.all }
      : over
        ? { kind: "clock", mood: "sad", says: t.timeUp }
        : verdict === "right"
          ? { kind: "lamp", mood: "glad", says: keeper.right }
          : verdict === "wrong"
            ? { kind: "paper", mood: "sad", says: keeper.wrong }
            : note && verdict
              ? { kind: "lamp", says: note.text }
              : last
                ? { kind: "clock", mood: "tense", says: keeper.hurry }
                : { kind: "lamp", says: keeper.find };

  return (
    <Play
      {...scene}
      aside={
        <div className="grid min-w-24 justify-items-center lg:min-w-32">
          <ul aria-hidden className="flex h-16 w-20 flex-col-reverse items-center lg:h-32 lg:w-28">
            {pile.map((title, i) => {
              const index = choices.indexOf(title);
              return (
                <Landing
                  key={title}
                  from={`book-${index}`}
                  className={`h-4 rounded-[3px] border-2 border-ink lg:h-7 ${["w-full", "w-11/12", "w-10/12", "w-11/12"][i]} ${i % 2 ? "translate-x-1" : ""} ${clothOf(index)}`}
                >
                  <span className="mx-auto block h-full w-1/2 border-x-2 border-current opacity-40" />
                </Landing>
              );
            })}
          </ul>
          <p className="max-w-24 rounded-control bg-surface px-2 text-center text-sm font-medium text-balance tabular-nums lg:max-w-none lg:text-base">
            {fill(t.found, { found })}
          </p>
        </div>
      }
    >
      <p className="sr-only">
        {/* The last round counts double. */}
        {fill(t.pickHint, {
          right: round.number === round.of ? 20 : 10,
          wrong: round.number === round.of ? 10 : 5,
        })}
      </p>
      <div className="relative">
        <ul className={`grid-cols-2 lg:grid-cols-4 ${stage.case}`}>
          {choices.map((title, index) => {
            const state = stateOf(title);
            const right = state === "right";
            const wrong = state === "wrong";
            const Icon = right ? Check : X;
            const points = saved(title)?.points;
            const shut = done || right || wrong || state === "sending";
            return (
              <li key={title} className={`grid ${right || wrong ? "relative z-10" : ""}`}>
                <span
                  className={`grid ${css.deal}`}
                  style={
                    {
                      animationDelay: `${index * 40}ms`,
                      "--tilt": `${index % 2 ? 10 : -10}deg`,
                    } as CSSProperties
                  }
                >
                  <button
                    id={`book-${index}`}
                    type="button"
                    // Still reachable by keyboard after a pick, so focus is not lost.
                    aria-disabled={shut}
                    onClick={() => {
                      if (!shut) pick(title);
                    }}
                    className={`relative grid min-w-0 cursor-pointer rounded-cover text-center font-serif text-sm font-medium transition-transform duration-(--base) ease-glide active:scale-[0.98] aria-disabled:cursor-default lg:h-[clamp(112px,19svh,176px)] lg:text-base ${
                      state === "sending"
                        ? "-translate-y-1 scale-[1.02]"
                        : shut
                          ? ""
                          : "hover:-translate-y-1"
                    }`}
                  >
                    {right && <Scraps count={14} />}
                    {/* A book that was found leaves a gap with its name. */}
                    <span
                      className={`relative grid min-h-13 min-w-0 place-items-center overflow-hidden rounded-cover border-2 px-4 py-1 transition-opacity duration-(--base) lg:px-3 ${wrong ? css.shake : ""} ${right ? "border-dashed border-surface/50 text-surface" : `border-ink ${clothOf(index)}`} ${!right && shut && state !== "sending" ? "opacity-60" : ""}`}
                    >
                      {!right && (
                        <>
                          {/* On phones the books lie flat, with their spines out. */}
                          <span
                            aria-hidden
                            className="absolute inset-x-2 inset-y-0 border-x-2 border-current opacity-40 lg:hidden"
                          />
                          <FrameArt
                            frame={frames[index % frames.length]}
                            className="absolute inset-0 hidden size-full opacity-60 lg:block"
                          />
                        </>
                      )}
                      <span
                        lang="en"
                        className={`relative max-w-full min-w-0 break-words ${wrong ? "line-through" : ""}`}
                      >
                        {title}
                      </span>
                    </span>
                    {(right || wrong) && (
                      <span className={`${css.stamp} absolute -right-1 -bottom-2 z-20 lg:-top-1 lg:bottom-auto flex items-center gap-1 rounded-control border-2 border-ink bg-surface px-1 font-sans text-sm text-ink tabular-nums lg:px-2`}>
                        <Icon
                          role="img"
                          aria-label={right ? t.correct : t.notCorrect}
                          size={16}
                          strokeWidth={1.5}
                        />
                        {points !== undefined && signedPoints(points, language)}
                      </span>
                    )}
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
        {row > 1 && (
          <p key={row} className="pointer-events-none absolute inset-x-0 -bottom-3 z-20 text-center text-sm font-medium">
            <span className={`${css.stamp} inline-block rounded-full border-2 border-ink bg-highlight px-3 text-ink`}>
              {fill(t.inARow, { count: row })}
              {streak && row > 2 && round.mine.length > 0 && ` ${signedPoints(rowPoints(row, round.number === round.of), language)}`}
            </span>
          </p>
        )}
      </div>
      <p role="status" className="sr-only">
        {note?.text}
      </p>
    </Play>
  );
}
