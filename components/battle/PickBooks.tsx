"use client";

import { Check, X } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { FrameArt } from "@/components/card/CoverArt";
import { rowPoints, type Round, type Verdict } from "@/lib/battle/shared";
import { frames } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { clothOf } from "./ClothBook";
import { Scraps } from "./Emote";
import css from "./fun.module.css";
import { signedPoints } from "./Points";

/** Eight cloth-bound books. Tap the four that this author wrote. */
export function PickBooks({
  round,
  choices,
  over,
  streak,
  send,
  children,
}: {
  round: Round;
  choices: string[];
  over: boolean;
  /** Right answers in a row, from earlier rounds too. */
  streak?: number;
  send: (text: string) => Promise<Verdict>;
  /** Shown right under the books, where a thumb can reach it. */
  children?: ReactNode;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const [picked, setPicked] = useState<Record<string, Verdict | "sending">>({});
  const [note, setNote] = useState("");

  const saved = (title: string) =>
    round.mine.find((answer) => answer.text === title);
  const stateOf = (title: string) => {
    const answer = saved(title);
    return answer ? (answer.right ? "right" : "wrong") : picked[title];
  };
  const found = choices.filter((title) => stateOf(title) === "right").length;
  // Without it, only this round counts.
  const row = streak ?? round.mine.length - 1 - round.mine.findLastIndex((a) => !a.right);
  const done = over || found === 4;

  const pick = async (title: string) => {
    setPicked((now) => ({ ...now, [title]: "sending" }));
    const verdict = await send(title);
    setPicked((now) => ({ ...now, [title]: verdict }));
    const text = verdict === "wrong" ? t.verdicts.notTheirs : t.verdicts[verdict];
    setNote(fill(text, { book: title }));
  };

  return (
    <>
      {/* Phones showed it before the round. Here all eight books must fit. */}
      <p className="sr-only text-center text-sm text-balance text-muted lg:not-sr-only lg:mt-4">
        {/* The last round counts double. */}
        {fill(t.pickHint, {
          right: round.number === round.of ? 20 : 10,
          wrong: round.number === round.of ? 10 : 5,
        })}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-4">
        {choices.map((title, index) => {
          const state = stateOf(title);
          const right = state === "right";
          const wrong = state === "wrong";
          const Icon = right ? Check : X;
          const points = saved(title)?.points;
          const shut = done || right || wrong || state === "sending";
          return (
            <li
              key={title}
              className={`grid ${css.deal}`}
              style={
                {
                  animationDelay: `${index * 40}ms`,
                  "--tilt": `${index % 2 ? 10 : -10}deg`,
                } as CSSProperties
              }
            >
              <button
                type="button"
                // Still reachable by keyboard after a pick, so focus is not lost.
                aria-disabled={shut}
                onClick={() => {
                  if (!shut) pick(title);
                }}
                className={`relative grid min-w-0 cursor-pointer rounded-cover text-center font-serif text-sm font-medium transition-transform duration-(--base) ease-glide active:scale-[0.98] aria-disabled:cursor-default lg:aspect-[300/380] ${
                  right
                    ? "-translate-y-1"
                    : state === "sending"
                      ? "scale-[0.98]"
                      : shut
                        ? ""
                        : "hover:-translate-y-1"
                }`}
              >
                {right && <Scraps count={14} />}
                {/* Only the book fades, so the points stay easy to read. */}
                <span
                  className={`relative grid min-h-16 ${right ? css.hop : wrong ? css.shake : ""} min-w-0 place-items-center overflow-hidden rounded-cover px-4 py-2 transition-opacity duration-(--base) ${clothOf(index)} ${!right && shut && state !== "sending" ? "opacity-50" : ""}`}
                >
                  <span
                    aria-hidden
                    className="absolute inset-1 rounded-[2px] border border-current opacity-40 lg:hidden"
                  />
                  <FrameArt
                    frame={frames[index % frames.length]}
                    className="absolute inset-0 hidden size-full opacity-60 lg:block"
                  />
                  <span
                    lang="en"
                    className={`relative max-w-full min-w-0 break-words ${wrong ? "line-through" : ""}`}
                  >
                    {title}
                  </span>
                </span>
                {(right || wrong) && (
                  <span className={`${css.stamp} absolute -top-1 -right-1 z-20 flex items-center gap-1 rounded-control border border-line bg-surface px-2 py-1 font-sans text-sm text-ink tabular-nums`}>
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
            </li>
          );
        })}
      </ul>
      {children}
      <p className="mt-2 flex min-h-8 flex-wrap items-center justify-center gap-2 text-center font-medium">
        {fill(t.found, { found })}
        {row > 1 && (
          <span
            key={row}
            className={`${css.stamp} rounded-full bg-highlight px-3 py-1 text-sm text-ink`}
          >
            {fill(t.inARow, { count: row })}
            {streak && row > 2 && round.mine.length > 0 && ` ${signedPoints(rowPoints(row, round.number === round.of), language)}`}
          </span>
        )}
      </p>
      <p role="status" className="mt-1 min-h-10 text-center text-sm text-muted">
        {note}
      </p>
    </>
  );
}
