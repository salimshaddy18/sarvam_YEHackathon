"use client";

import { useState } from "react";
import { playerName, ways, type FriendScores } from "@/lib/battle/shared";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import fun from "./fun.module.css";
import { useAct } from "./useAct";

const steps = [
  { kind: "trophy", order: "order-2", block: "bg-accent pb-16 text-on-accent" },
  { kind: "mug", order: "order-1", block: "bg-accent/25 pb-8" },
  { kind: "lamp", order: "order-3", block: "bg-accent/12" },
] as const;

/** The three best of the week on their steps, and everyone else below. */
export function Podium({ scores }: { scores: FriendScores["scores"] }) {
  const { messages, language } = useI18n();
  const { battle: t, auth } = messages;
  const played = ways.filter((way) => scores.some((score) => score.way === way));
  const [way, setWay] = useState(played[0]);
  const { perform, as } = useAct();
  const number = new Intl.NumberFormat(localeOf(language));
  const all = scores.filter((score) => score.way === way);
  const name = (score: (typeof all)[number]) =>
    score.me ? t.you : playerName(score, auth.guestName);

  return (
    <>
      {played.length > 1 && (
        <div role="group" aria-label={t.arena.pickGame} className="mt-4 flex flex-wrap gap-2">
          {played.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === way}
              onClick={() => setWay(option)}
              className="min-h-11 cursor-pointer rounded-control border border-line px-3 text-sm font-medium transition-transform duration-(--fast) ease-glide active:scale-[0.98] aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
            >
              {option === "pick" || option === "type"
                ? `${t.games.scribble.name} · ${option === "type" ? t.naming : t.pick}`
                : t.games[option].name}
            </button>
          ))}
        </div>
      )}
      <ol key={way} className="mt-8 grid grid-cols-3 items-end gap-1">
        {all.slice(0, 3).map((score, i) => {
          const { kind, order, block } = steps[i];
          return (
            <li key={score.username} className={`min-w-0 text-center ${order}`}>
              <button
                type="button"
                aria-label={t.arena.dance}
                onClick={() => perform(kind, kind)}
                className={`mx-auto -mb-1 block aspect-square w-full max-w-32 cursor-pointer ${css.trophy}`}
              >
                <EmoteArt key={as(kind).key} live={as(kind).live} kind={kind} className="size-full" />
              </button>
              <div className={`rounded-t-control px-2 py-3 ${block} ${fun.grow}`}>
                <span className="block font-serif text-title font-medium">{number.format(score.place)}</span>
                <span className="line-clamp-2 font-medium break-words">{name(score)}</span>
                <span className="block font-serif text-section font-medium tabular-nums">
                  {number.format(score.score)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      {all.length > 3 && (
        <ol start={4} className="divide-y divide-line border-t border-line">
          {all.slice(3).map((score) => (
            <li key={score.username} className={`flex min-h-12 items-center gap-3 py-2 ${score.me ? "font-medium" : ""}`}>
              <span className="w-6 shrink-0 text-center text-muted tabular-nums">{number.format(score.place)}</span>
              <span className="min-w-0 flex-1 break-words">{name(score)}</span>
              <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                {number.format(score.score)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
