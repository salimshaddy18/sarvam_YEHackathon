import type { CSSProperties } from "react";
import type { Emote } from "@/lib/battle/shared";
import css from "./fun.module.css";

// A small cast from the world of books: a book, an owl, a candle and an
// inkpot, and a few special guests. Each emote is one of them, and fun.module.css makes them move.

const line = {
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const out = "stroke-ink";

/** The cloth-bound book. Its face is whatever is put on the cover. */
function Book({ children }: { children: React.ReactNode }) {
  return (
    <>
      <rect x="27" y="20" width="54" height="66" rx="5" className={`fill-surface ${out}`} />
      <path d="M76 30V78M72 30V78" className="stroke-line" />
      <rect x="20" y="15" width="54" height="66" rx="5" className={`fill-accent ${out}`} />
      <path d="M28 16V80" className={out} strokeWidth="2" />
      <path d="M34 22H68V74H34Z" className="fill-none stroke-highlight" strokeWidth="1.5" />
      <path d="M58 15V6l5 4 5-4v9" className={`fill-highlight ${out}`} strokeWidth="2" />
      {children}
    </>
  );
}

const Heart = ({ x, y, size, className, style }: {
  x: number;
  y: number;
  size: number;
  className?: string;
  style?: CSSProperties;
}) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path
      d="M0 9C-12 0-9-9-4-9-1-9 0-6 0-5 0-6 1-9 4-9 9-9 12 0 0 9Z"
      className={`fill-highlight ${out} ${className}`}
      style={style}
      strokeWidth={2 / size}
    />
  </g>
);

const wait = (ms: number, side = 4) =>
  ({ "--wait": `${ms}ms`, "--side": `${side}px` }) as CSSProperties;

const drawings: Record<Emote, React.ReactNode> = {
  clap: (
    <>
      <g className={`${css.nod} ${css.feet}`}>
        <Book>
          <path d="M38 40q5-8 10 0M54 40q5-8 10 0" className="fill-none stroke-surface" />
          <path d="M42 50q9 10 18 0Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        </Book>
      </g>
      <g className={css.spark}>
        <path d="M50 54V46M35 58l-6-6M65 58l6-6M32 70H24M68 70h8" className={out} />
      </g>
      <path className={`fill-surface ${out} ${css["hand-left"]}`} d="M48 62c-3-3-6 0-5 4l-2-4c-3-3-7-1-5 4-5-1-6 3-4 7 3 9 10 13 17 11V64Z" />
      <path className={`fill-surface ${out} ${css["hand-right"]}`} d="M52 62c3-3 6 0 5 4l2-4c3-3 7-1 5 4 5-1 6 3 4 7-3 9-10 13-17 11V64Z" />
    </>
  ),
  laugh: (
    <>
      <g className={`${css.rock} ${css.feet}`}>
        <Book>
          <path d="M36 42l9-5-9-4M66 33l-9 4 9 5" className="fill-none stroke-surface" />
          <g className={`${css.guffaw} ${css.top}`}>
            <path d="M36 49H66Q66 72 51 72 36 72 36 49Z" className={`fill-ink ${out}`} />
            <path d="M42 66q9-9 18 0-9 8-18 0Z" className="fill-highlight" stroke="none" />
            <path d="M39 50H63v4H39Z" className="fill-surface" stroke="none" />
          </g>
        </Book>
      </g>
      <path d="M17 36c-7 5-7 11-1 11s5-6 1-11Z" className={`fill-surface ${out} ${css["tear-left"]}`} strokeWidth="2" />
      <path d="M85 36c7 5 7 11 1 11s-5-6-1-11Z" className={`fill-surface ${out} ${css["tear-right"]}`} strokeWidth="2" />
    </>
  ),
  wow: (
    <>
      <g className={`${css.startle} ${css.feet}`}>
        <path d="M24 48q-14 10-6 28 8-4 10-14Z" className={`fill-ink ${out} ${css["flap-left"]}`} />
        <path d="M76 48q14 10 6 28-8-4-10-14Z" className={`fill-ink ${out} ${css["flap-right"]}`} />
        <path d="M22 14l12 8q16-6 32 0l12-8q4 14 2 24v28q0 24-30 24T20 66V38q-2-10 2-24Z" className={`fill-muted ${out}`} />
        <path d="M34 62q16-9 32 0v10q-2 13-16 13T34 72Z" className={`fill-surface ${out}`} strokeWidth="2" />
        <path d="M42 70l4 4 4-4 4 4 4-4" className="fill-none stroke-muted" strokeWidth="2" />
        <g className={css.bulge}>
          <circle cx="36" cy="40" r="13" className={`fill-surface ${out}`} />
          <circle cx="64" cy="40" r="13" className={`fill-surface ${out}`} />
          <circle cx="36" cy="40" r="4" className="fill-ink" stroke="none" />
          <circle cx="64" cy="40" r="4" className="fill-ink" stroke="none" />
        </g>
        <g className={`fill-none ${css.glasses}`}>
          <circle cx="36" cy="40" r="16" className="stroke-highlight" strokeWidth="4" />
          <circle cx="64" cy="40" r="16" className="stroke-highlight" strokeWidth="4" />
        </g>
        <path d="M50 48l-6 6 6 3 6-3Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <ellipse cx="50" cy="62" rx="4" ry="5" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M38 91v4M44 91v4M56 91v4M62 91v4" className={out} />
      </g>
    </>
  ),
  fire: (
    <>
      <g className={`${css.stomp} ${css.feet}`}>
        <g className={`${css.flame} ${css.feet}`}>
          <path d="M50 2c4 12 21 17 17 34-2 9-9 13-17 13s-15-4-17-13c-2-10 6-13 7-21 4 3 6 6 6 9 4-7 6-13 4-22Z" className={`fill-highlight ${out}`} />
          <path d="M50 23c2 6 9 9 7 17-1 4-4 6-7 6s-6-2-7-6c-1-6 6-9 7-17Z" className="fill-surface" stroke="none" />
        </g>
        <path d="M32 46H68V86H32Z" className={`fill-surface ${out}`} />
        <path d="M32 46h36v8q-4 8-8 0-4-4-7 1-3 9-7 0-4-5-7 0-4 5-7-2Z" className={`fill-paper ${out}`} strokeWidth="2" />
        <path d="M37 59l10 4M63 59l-10 4" className={out} />
        <circle cx="43" cy="67" r="3" className="fill-ink" stroke="none" />
        <circle cx="57" cy="67" r="3" className="fill-ink" stroke="none" />
        <path d="M42 75q9 6 17-3" className={`fill-none ${out}`} />
        <path d="M20 84H80Q78 95 66 95H34Q22 95 20 84Z" className={`fill-accent ${out}`} />
        <path d="M80 86q12-3 10 5-4 5-14 1" className={`fill-none ${out}`} />
      </g>
      <g className="fill-highlight stroke-ink" strokeWidth="1.5">
        <circle cx="20" cy="40" r="3" className={css.drift} style={wait(0, -5)} />
        <circle cx="80" cy="36" r="3.5" className={css.drift} style={wait(350, 5)} />
        <circle cx="26" cy="22" r="2.5" className={css.drift} style={wait(700, 6)} />
      </g>
    </>
  ),
  heart: (
    <>
      <g className={`${css.sway} ${css.feet}`}>
        <Book>
          <Heart x={41} y={41} size={0.95} className={css.beat} />
          <Heart x={61} y={41} size={0.95} className={css.beat} />
          <path d="M40 57q11 12 22 0Z" className={`fill-surface ${out}`} strokeWidth="2" />
        </Book>
      </g>
      <Heart x={14} y={34} size={0.8} className={css.drift} style={wait(0, -6)} />
      <Heart x={88} y={30} size={1} className={css.drift} style={wait(300, 6)} />
      <Heart x={50} y={14} size={0.7} className={css.drift} style={wait(650, 5)} />
    </>
  ),
  cry: (
    <>
      <ellipse cx="50" cy="91" rx="42" ry="6" className={`fill-ink ${css.puddle}`} stroke="none" />
      <g className={css.wobble}>
        <g className={`${css.sway} ${css.feet}`}>
          <path d="M58 30Q62 6 84 3 86 20 63 31Z" className={`fill-surface ${out}`} />
          <path d="M60 30Q68 14 82 5" className={`fill-none ${out}`} strokeWidth="2" />
        </g>
        <path d="M36 30H64V40Q82 44 82 62V78Q82 90 70 90H30Q18 90 18 78V62Q18 44 36 40Z" className={`fill-accent ${out}`} />
        <rect x="31" y="25" width="38" height="9" rx="3" className={`fill-highlight ${out}`} />
        <path d="M29 57l11-6M71 57l-11-6" className="stroke-surface" />
        <circle cx="37" cy="63" r="6" className={`fill-surface ${out}`} strokeWidth="2" />
        <circle cx="63" cy="63" r="6" className={`fill-surface ${out}`} strokeWidth="2" />
        <circle cx="37" cy="64" r="2.5" className="fill-ink" stroke="none" />
        <circle cx="63" cy="64" r="2.5" className="fill-ink" stroke="none" />
        <path d="M41 81q9-12 18 0Z" className={`fill-ink ${out}`} strokeWidth="2" />
      </g>
      <path d="M33 68h8v18q-4 6-8 0Z" className={`fill-surface ${out} ${css.stream} ${css.top}`} strokeWidth="2" />
      <path d="M59 68h8v18q-4 6-8 0Z" className={`fill-surface ${out} ${css.stream} ${css.top}`} strokeWidth="2" />
    </>
  ),
  // The special ones, each unlocked by an achievement.
  king: (
    <>
      <path d="M22 34Q2 62 8 90 22 82 30 88L74 88Q86 82 94 90 98 62 78 34Z" className={`fill-muted ${out} ${css.sway} ${css.top}`} />
      <g className={`${css.nod} ${css.feet}`}>
        <Book>
          <g className={css.crown}>
            <path d="M28 14L24-6 37 4 47-12 57 4 70-6 66 14Z" className={`fill-highlight ${out}`} />
            <path d="M29 8H65" className={out} strokeWidth="2" />
            <circle cx="47" cy="-12" r="3" className={`fill-surface ${out}`} strokeWidth="2" />
            <circle cx="24" cy="-6" r="2.5" className={`fill-surface ${out}`} strokeWidth="2" />
            <circle cx="70" cy="-6" r="2.5" className={`fill-surface ${out}`} strokeWidth="2" />
          </g>
          <path d="M42 60q10 7 20-4" className="fill-none stroke-surface" />
          <g className={css.shades}>
            <path d="M31 36H71V41H68Q67 51 59 51 52 51 51 42 50 51 43 51 35 51 34 41H31Z" className={`fill-ink ${out}`} />
            <path d="M38 41l6 6M56 41l6 6" className="stroke-surface" strokeWidth="2" />
          </g>
        </Book>
      </g>
      <g className={`fill-highlight ${out} ${css.spark}`} strokeWidth="1.5">
        <path d="M10 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM90 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
      </g>
    </>
  ),
  dragon: (
    <>
      <g className={`${css.breath} ${css.left}`}>
        <path d="M58 60Q74 40 104 40 96 48 106 55 95 58 104 68 92 68 96 80 76 80 58 67Z" className={`fill-highlight ${out}`} />
        <path d="M62 62Q76 53 90 54 84 60 90 65 76 70 62 65Z" className="fill-surface" stroke="none" />
      </g>
      <g className={css.wobble}>
        <path d="M22 44Q4 40-2 18 14 20 20 28 22 18 30 14 34 30 34 44Z" className={`fill-highlight ${out} ${css["flap-left"]}`} />
        <path d="M34 34L30 10 44 26 50 8 56 28Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M16 90Q10 62 26 44 38 28 56 32 74 36 78 48 80 56 70 57L46 58Q46 76 54 90Z" className={`fill-accent ${out}`} />
        <path d="M30 90Q28 72 38 62M24 78h10M26 68h9" className="fill-none stroke-highlight" strokeWidth="2" />
        <g className={`${css.jaw} ${css.left}`}>
          <path d="M44 60L68 68Q70 76 60 77 46 77 42 66Z" className={`fill-accent ${out}`} />
        </g>
        <path d="M58 57l3 6 3-6M67 57l3 6 3-6" className={`fill-surface ${out}`} strokeWidth="2" />
        <path d="M44 38L58 43Q55 50 48 48 43 45 44 38Z" className={`fill-surface ${out}`} strokeWidth="2" />
        <circle cx="51" cy="44" r="2.5" className="fill-ink" stroke="none" />
        <path d="M42 34L60 41" className={out} strokeWidth="4" />
        <circle cx="71" cy="47" r="2" className="fill-ink" stroke="none" />
      </g>
    </>
  ),
  worm: (
    <>
      <g className={`${css.peek} ${css.feet}`}>
        <path d="M40 90Q28 74 42 64 56 56 46 44 38 30 52 22 70 18 72 34 73 44 65 50 58 58 66 68 72 78 62 90Z" className={`fill-highlight ${out}`} />
        <path d="M46 78q10 5 19-3M44 66q9 5 17-2M51 53q8 3 13-3" className={`fill-none ${out}`} strokeWidth="2" />
        <path d="M50 22Q46 10 38 8M64 21Q68 9 76 8" className={`fill-none ${out}`} strokeWidth="2" />
        <circle cx="37" cy="7" r="4" className={`fill-accent ${out} ${css.beat}`} strokeWidth="2" />
        <circle cx="77" cy="7" r="4" className={`fill-accent ${out} ${css.beat}`} strokeWidth="2" />
        <circle cx="52" cy="33" r="8" className={`fill-surface ${out}`} />
        <circle cx="70" cy="33" r="8" className={`fill-surface ${out}`} />
        <circle cx="53" cy="34" r="3" className="fill-ink" stroke="none" />
        <path d="M66 34q4-5 8 0" className={`fill-none ${out}`} strokeWidth="2" />
        <path d="M55 45q6 6 11-1" className={`fill-none ${out}`} />
      </g>
      <path d="M50 78Q32 66 6 70V94Q32 90 50 99 68 90 94 94V70Q68 66 50 78Z" className={`fill-surface ${out}`} />
      <path d="M50 78V98M14 77q16-2 28 5M14 84q16-2 28 5M86 77q-16-2-28 5M86 84q-16-2-28 5" className="fill-none stroke-muted" strokeWidth="2" />
      <g className={`fill-surface ${out}`} strokeWidth="1.5">
        <path d="M14 48h9v11h-9Z" className={css.drift} style={wait(0, -7)} />
        <path d="M82 44h9v11h-9Z" className={css.drift} style={wait(350, 7)} />
        <path d="M22 26h8v10h-8Z" className={css.drift} style={wait(700, 6)} />
      </g>
    </>
  ),
  quill: (
    <>
      <path d="M8 82Q46 92 96 22 74 60 8 82Z" className={`fill-ink ${css.slash}`} stroke="none" />
      <g className={css.lunge}>
        <path d="M34 84Q14 58 28 28 40 6 66-2 66 22 58 42 52 66 40 82Z" className={`fill-surface ${out}`} />
        <path d="M38 88Q38 48 60 8" className={`fill-none ${out}`} strokeWidth="2" />
        <path d="M22 54l9 1M22 42l11 2M58 40l-10 1M62 24l-9 2" className={out} strokeWidth="2" />
        <path d="M27 34L58 30 56 42 28 45Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <circle cx="36" cy="39" r="4" className="fill-surface" stroke="none" />
        <circle cx="50" cy="37" r="4" className="fill-surface" stroke="none" />
        <circle cx="37" cy="39" r="2" className="fill-ink" stroke="none" />
        <circle cx="51" cy="37" r="2" className="fill-ink" stroke="none" />
        <path d="M27 37l-11-5M27 41l-10 4" className={out} />
        <path d="M34 53q7 5 13-3" className={`fill-none ${out}`} />
        <path d="M34 82h9l-3 14Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M52 56L64 62" className={out} />
        <g className={`${css.fence} ${css.left}`}>
          <path d="M64 62L100 44" className={out} strokeWidth="4" />
          <path d="M66 53l6 13" className="stroke-highlight" strokeWidth="5" />
        </g>
      </g>
    </>
  ),
  ghost: (
    <g className={`${css.boo} ${css.feet}`}>
      <path d="M22 88V44Q22 10 50 10T78 44V88L69 80 60 90 50 80 40 90 31 80Z" className={`fill-surface ${out}`} />
      <path d="M24 52Q8 50 6 34 14 32 18 40 24 42 28 42Z" className={`fill-surface ${out} ${css["flap-left"]}`} />
      <path d="M76 52Q92 50 94 34 86 32 82 40 76 42 72 42Z" className={`fill-surface ${out} ${css["flap-right"]}`} />
      <g className={css.bulge}>
        <ellipse cx="40" cy="38" rx="6" ry="9" className="fill-ink" stroke="none" />
        <ellipse cx="60" cy="38" rx="6" ry="9" className="fill-ink" stroke="none" />
        <circle cx="42" cy="34" r="2" className="fill-surface" stroke="none" />
        <circle cx="62" cy="34" r="2" className="fill-surface" stroke="none" />
      </g>
      <g className={`${css.guffaw} ${css.top}`}>
        <path d="M37 54Q50 50 63 54 64 74 50 74T37 54Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M44 66q6-6 12 0v10q-6 8-12 0Z" className={`fill-highlight ${out}`} strokeWidth="2" />
      </g>
    </g>
  ),
  boom: (
    <>
      <g className={css.blast}>
        <path d="M50-4l8 16 15-11 1 19 19-3-9 17 16 9-17 7 6 17-19-4-4 18-16-13-14 13-6-18-19 4 6-17-17-7 16-9-9-17 19 3 1-19 15 11Z" className={`fill-highlight ${out}`} />
        <path d="M50 12l5 11 10-6v12l12 1-8 9 8 9-12 2-2 11-13-6-13 6-2-11-12-2 8-9-8-9 12-1V17l10 6Z" className="fill-surface" stroke="none" />
      </g>
      <g className={`fill-surface ${out}`} strokeWidth="2">
        <path d="M12 26h12v14H12Z" className={css["tear-left"]} />
        <path d="M78 24h12v14H78Z" className={css["tear-right"]} />
        <path d="M44 4h12v14H44Z" className={css.drift} style={wait(200, 8)} />
      </g>
      <g className={`${css.stomp} ${css.feet}`}>
        <path d="M22 50H78V92H22Z" className={`fill-accent ${out}`} />
        <path d="M22 50L16 40 34 45 42 34 50 45 60 34 67 45 84 40 78 50Z" className={`fill-surface ${out}`} />
        <circle cx="38" cy="65" r="8" className={`fill-surface ${out}`} strokeWidth="2" />
        <circle cx="62" cy="65" r="8" className={`fill-surface ${out}`} strokeWidth="2" />
        <g className={`fill-none ${out}`} strokeWidth="2">
          <path d="M38 65q3-3 4 1-1 5-6 3-4-5 1-9" className={css.dizzy} />
          <path d="M62 65q3-3 4 1-1 5-6 3-4-5 1-9" className={css.dizzy} />
        </g>
        <path d="M41 82q3-5 6 0t6 0 6 0" className="fill-none stroke-surface" />
      </g>
    </>
  ),
};

/** One character. `live` plays it once, otherwise it waits for a pointer. */
export function EmoteArt({
  kind,
  live = false,
  className = "",
}: {
  kind: Emote;
  live?: boolean;
  className?: string;
}) {
  return (
    // Always in daylight colours, like a printed sticker.
    <span
      data-theme="light"
      aria-hidden
      className={`inline-block ${live ? css.live : ""} ${className}`}
    >
      <svg viewBox="-4 -4 108 108" className={`size-full overflow-visible ${css.cast}`} {...line}>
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
