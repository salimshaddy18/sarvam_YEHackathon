import type { CSSProperties } from "react";
import { isLegend, type Crew, type Emote } from "@/lib/battle/shared";
import colours from "./cast.module.css";
import * as cast from "./cast";
import * as crew from "./crew";
import css from "./fun.module.css";
import * as legends from "./legends";

// cast.tsx draws the emotes, legends.tsx the hardest ones to earn, and crew.tsx
// everyone else. fun.module.css and legends.module.css make them move.

const line = {
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

type Kind = Emote | Crew;
const drawings: Record<Kind, React.ReactNode> = { ...cast, ...crew, ...legends };

/** A character inside a bigger drawing. A parent with css.live plays it. */
export function Figure({ kind, x, y, size }: { kind: Crew; x: number; y: number; size: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="-4 -4 108 108" data-kind={kind} className={`overflow-visible ${css.cast} ${colours.cast}`} {...line}>
      {drawings[kind]}
    </svg>
  );
}

/** One character. `live` plays it once, otherwise it waits for a pointer. */
export function EmoteArt({
  kind,
  live = false,
  className = "",
}: {
  kind: Kind;
  live?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`inline-block ${live ? (isLegend(kind) ? "legend-live" : css.live) : ""} ${className}`}
    >
      <svg viewBox="-4 -4 108 108" data-kind={kind} className={`size-full overflow-visible ${css.cast} ${colours.cast}`} {...line}>
        {drawings[kind]}
      </svg>
    </span>
  );
}

/** Scraps of paper that fly out once. The parent must be `relative`. */
export function Scraps({ count, far = 72 }: { count: number; far?: number }) {
  const cloth = ["bg-highlight", "bg-accent", "bg-ink", "bg-highlight", "bg-muted"];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
        const reach = far * (0.6 + ((i * 7) % 5) / 10);
        return (
          <span
            key={i}
            className={`col-start-1 row-start-1 h-3 w-2 rounded-[2px] ${cloth[i % cloth.length]} ${css.scrap}`}
            style={
              {
                "--x": `${Math.round(Math.cos(angle) * reach)}px`,
                "--y": `${Math.round(Math.sin(angle) * reach + far / 4)}px`,
                "--turn": `${((i * 97) % 540) - 270}deg`,
                "--time": `${far > 100 ? 1500 : 800}ms`,
                "--wait": `${(i % 4) * 30}ms`,
              } as CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

/** Words that jump in one after another. */
export function Lettering({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className={css.word} style={{ animationDelay: `${Math.min(i, 12) * 70}ms` }}>
              {word}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
