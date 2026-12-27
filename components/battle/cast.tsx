import type { CSSProperties } from "react";
import css from "./fun.module.css";

// The richer drawings. Light comes from the top left: `lit` lays a pale layer
// over a colour and `dim` a dark one, so depth never needs a new colour.

export const out = "stroke-ink";
export const lit = (opacity = 0.2) => ({ className: "fill-surface", stroke: "none", opacity });
export const dim = (opacity = 0.25) => ({ className: "fill-ink", stroke: "none", opacity });
/** The point a part turns around, inside its own box. */
export const at = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}% ${y}%` });

const Tear = ({ className }: { className: string }) => (
  <g className={className}>
    <path d="M0-6C5 0 5 6 0 6S-5 0 0-6Z" className={`fill-surface ${out}`} strokeWidth="2" />
    <path d="M1 4Q3 2 2-1" className="fill-none stroke-muted" strokeWidth="1.2" />
  </g>
);

/** A fist, at 37 73. */
export const Fist = () => (
  <>
    <path d="M31 68Q34 64 38 67 44 66 44 70 47 72 44 75 44 79 39 79 32 81 30 77Z" className={`fill-surface ${out}`} strokeWidth="2" />
    <path d="M39 71h4M39 75h4" className={out} strokeWidth="1.5" />
  </>
);

export const Arm = ({ d, sleeve = "stroke-accent" }: { d: string; sleeve?: string }) => (
  <>
    <path d={d} className={`fill-none ${out}`} strokeWidth="8" />
    <path d={d} className={`fill-none ${sleeve}`} strokeWidth="4" />
  </>
);

/** The same part on both sides, turned around the upright line at `x`. */
export const Both = ({ x, children }: { x: number; children: React.ReactNode }) => (
  <>
    <g>{children}</g>
    <g transform={`translate(${2 * x} 0) scale(-1 1)`}>{children}</g>
  </>
);

export const Eye = ({ x, y, r = 7.5, look = 0 }: { x: number; y: number; r?: number; look?: number }) => (
  <>
    <circle cx={x} cy={y} r={r} className={`fill-surface ${out}`} strokeWidth="2" />
    <circle cx={x + look} cy={y} r={r * 0.55} className="fill-ink" stroke="none" />
    <circle cx={x + look - r * 0.2} cy={y - r * 0.2} r={r * 0.2} className="fill-surface" stroke="none" />
  </>
);

/** Pale lines on a dark cover, with an inky edge. */
const Chalk = ({ d }: { d: string }) => (
  <>
    <path d={d} className={`fill-none ${out}`} strokeWidth="7" />
    <path d={d} className="fill-none stroke-surface" strokeWidth="3.5" />
  </>
);

const Cheeks = () => (
  <>
    <ellipse cx="36" cy="43" rx="4" ry="2.5" className="fill-highlight" stroke="none" opacity=".55" />
    <ellipse cx="68" cy="43" rx="4" ry="2.5" className="fill-highlight" stroke="none" opacity=".55" />
  </>
);

const Heart = ({ x, y, size, className }: { x: number; y: number; size: number; className?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g className={className}>
      <path d="M0 9C-12 0-9-9-4-9-1-9 0-6 0-5 0-6 1-9 4-9 9-9 12 0 0 9Z" className={`fill-highlight ${out}`} strokeWidth={2.2 / size} />
      <path d="M0 7C8 1 8-6 5-7 6-2 3 3-3 4Z" {...dim(0.18)} />
      <path d="M-6-3Q-6-6-4-6.5" className="fill-none stroke-surface" strokeWidth="1.6" />
    </g>
  </g>
);

/** A loose page, for things that fly. */
const Page = ({ x, y, className }: { x: number; y: number; className: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={className}>
      <path d="M-5-7H3L6-4V7H-5Z" className={`fill-surface ${out}`} strokeWidth="1.5" />
      <path d="M-2-2H3M-2 1H3M-2 4H1" className="stroke-muted" strokeWidth="1" />
    </g>
  </g>
);

const Boots = ({ left = "", right = "" }) => (
  <>
    <g className={left} style={at(80, 0)}>
      <path d="M36 84V90Q24 87 23 95H42V84Z" className={`fill-muted ${out}`} strokeWidth="2" />
      <path d="M27 91q3-2 6-1" className="fill-none stroke-surface" strokeWidth="1.5" opacity=".6" />
    </g>
    <g className={right} style={at(20, 0)}>
      <path d="M66 86V90Q79 87 80 95H60V86Z" className={`fill-muted ${out}`} strokeWidth="2" />
      <path d="M71 90q3-1 5 1" className="fill-none stroke-surface" strokeWidth="1.5" opacity=".6" />
    </g>
  </>
);

/** The leather book. Its face, in `children`, sits around x 52. */
const Tome = ({ ribbon = "", children }: { ribbon?: string; children: React.ReactNode }) => (
  <>
    <path d="M58 82V97L62 93 66 97V82Z" className={`fill-highlight ${out} ${ribbon} ${css.top}`} strokeWidth="2" />
    {/* Back cover, then the pages, then the front cover */}
    <path d="M32 17H81Q86 17 86 22V84Q86 89 81 89H32Z" className={`fill-accent ${out}`} />
    <path d="M32 17H81Q86 17 86 22V84Q86 89 81 89H32Z" {...dim(0.4)} />
    <path d="M72 14L82 20V85H34L28 80Z" className={`fill-surface ${out}`} strokeWidth="2" />
    <path d="M76 20V82M79 21V83M34 82.5H80" className="stroke-muted" strokeWidth="1" opacity=".7" />
    <path d="M24 9H69Q74 9 74 14V76Q74 81 69 81H24Q18 81 18 75V15Q18 9 24 9Z" className={`fill-accent ${out}`} />
    {/* Leather: light on the shoulder, shade in the far corner, a few creases */}
    <path d="M32 11H66Q70 11 68 14 44 18 34 46L32 48Z" {...lit(0.16)} />
    <path d="M72 34V75Q72 79 68 79H40Q66 74 72 34Z" {...dim(0.32)} />
    <path d="M38 73l3 1M64 24l2 2M44 77l4-1M66 68l2-3M36 61l1 3" className="stroke-surface" strokeWidth="1" opacity=".35" />
    {/* The rounded spine with raised bands */}
    <path d="M24 10.5H29V79.5H24Q19.5 79.5 19.5 75V15Q19.5 10.5 24 10.5Z" {...dim(0.38)} />
    <path d="M22 14V76" className="stroke-surface" strokeWidth="1.5" opacity=".4" />
    <path d="M19 20H29M19 34H29M19 56H29M19 70H29" className="stroke-highlight" strokeWidth="2.5" />
    <path d="M30 10V80" className={out} strokeWidth="1.5" />
    {/* Gold corners */}
    {["M63 10H69Q73 10 73 14V20Z", "M63 80H69Q73 80 73 76V70Z"].map((corner) => (
      <path key={corner} d={corner} className={`fill-highlight ${out}`} strokeWidth="1.5" />
    ))}
    <path d="M67 12L71 16" className="stroke-surface" strokeWidth="1.5" />
    <path d="M36 15H60M36 75H60" className="stroke-highlight" strokeWidth="1.5" />
    {children}
  </>
);

export const laugh = (
  <>
    <ellipse cx="53" cy="95" rx="34" ry="4" {...dim(0.18)} />
    <Boots left={css["laugh-foot"]} right={css["laugh-foot-late"]} />
    <g className={`${css["laugh-body"]} ${css.feet}`}>
      <Tome ribbon={css["laugh-ribbon"]}>
        {/* The face */}
        <g className={css["laugh-face"]}>
          <ellipse cx="36" cy="43" rx="4" ry="2.5" className="fill-highlight" stroke="none" opacity=".55" />
          <ellipse cx="68" cy="43" rx="4" ry="2.5" className="fill-highlight" stroke="none" opacity=".55" />
          <g className={css["laugh-shut"]}>
            <path d="M37 27L47 33 37 38M67 27L57 33 67 38" className={`fill-none ${out}`} strokeWidth="7" />
            <path d="M37 27L47 33 37 38M67 27L57 33 67 38" className="fill-none stroke-surface" strokeWidth="3.5" />
          </g>
          <g className={css["laugh-wide"]}>
            <circle cx="42" cy="32" r="7.5" className={`fill-surface ${out}`} strokeWidth="2" />
            <circle cx="62" cy="32" r="7.5" className={`fill-surface ${out}`} strokeWidth="2" />
            <circle cx="43" cy="32" r="4" className="fill-ink" stroke="none" />
            <circle cx="61" cy="32" r="4" className="fill-ink" stroke="none" />
            <circle cx="41.5" cy="30.5" r="1.5" className="fill-surface" stroke="none" />
            <circle cx="59.5" cy="30.5" r="1.5" className="fill-surface" stroke="none" />
          </g>
          <path d="M36 23q5-5 10-1M58 22q5-4 10 1" className={`fill-none stroke-highlight ${css["laugh-brows"]}`} />
          <g className={`${css["laugh-mouth"]} ${css.top}`}>
            <path d="M35 45Q52 50 69 45 70 70 52 70T35 45Z" className={`fill-ink ${out}`} />
            <path d="M37 47.5Q52 52 67 47.5L66 53Q52 57 38 53Z" className="fill-surface" stroke="none" />
            <path d="M46 50.5V54.5M52 51V55.5M58 50.5V54.5" className="stroke-line" strokeWidth="1" />
            <path d="M42 65Q46 58 52 61 58 58 62 65 52 72 42 65Z" className="fill-highlight" stroke="none" />
            <path d="M52 62V66" className="stroke-muted" strokeWidth="1.5" />
          </g>
        </g>
      </Tome>
      {/* One hand holds the belly, the other slaps the knee */}
      <g className={css["laugh-hold"]}>
        <path d="M19 52Q2 60 12 71 20 78 32 74" className={`fill-none ${out}`} strokeWidth="8" />
        <path d="M19 52Q2 60 12 71 20 78 32 74" className="fill-none stroke-accent" strokeWidth="4" />
        <Fist />
      </g>
      <g className={css["laugh-slap"]} style={at(0, 100)}>
        <path d="M84 56Q97 54 95 38" className={`fill-none ${out}`} strokeWidth="8" />
        <path d="M84 56Q97 54 95 38" className="fill-none stroke-accent" strokeWidth="4" />
        <path d="M90 40Q84 35 87 32 90 31 91 34L90 25Q92 22 94 25L95 31 96 23Q99 21 100 25L99 32 102 27Q105 26 105 30L102 39Q99 44 90 40Z" className={`fill-surface ${out}`} strokeWidth="2" />
        <path d="M92 40Q99 42 102 36" className="fill-none stroke-muted" strokeWidth="1.5" />
      </g>
    </g>
    <g transform="translate(15 31)"><Tear className={css["laugh-tear-left"]} /></g>
    <g transform="translate(84 9)"><Tear className={css["laugh-tear-right"]} /></g>
  </>
);

export const dragon = (
  <>
    {/* It guards a book, of course */}
    <ellipse cx="44" cy="98" rx="42" ry="3" {...dim(0.18)} />
    <path d="M10 86H78V97H10Q4 97 4 91.5T10 86Z" className={`fill-muted ${out}`} />
    <path d="M13 89H78V94H13Q10 91.5 13 89Z" className={`fill-surface ${out}`} strokeWidth="1.5" />
    <path d="M16 91.5H76" className="stroke-muted" strokeWidth="1" />

    <g className={css["dragon-wing"]} style={at(95, 100)}>
      <path d="M28 66Q12 52-6 18-12 38-8 60 0 54 4 66 11 60 16 74Z" className={`fill-highlight ${out}`} />
      <path d="M28 66Q12 52-6 18-2 40 4 66 11 60 16 74Z" {...dim(0.16)} />
      <path d="M-6 18Q-2 44 4 66M-6 18Q8 50 16 74" className={`fill-none ${out}`} strokeWidth="1.5" />
      <path d="M-6 18Q12 52 28 66" className={`fill-none ${out}`} strokeWidth="5" />
      <path d="M-4 23Q13 53 27 65" className="fill-none stroke-accent" strokeWidth="2" />
    </g>

    <g className={css["dragon-body"]} style={at(45, 100)}>
      <path d="M31 46L18 46 25 55 12 58 20 66 8 72 18 78Z" className={`fill-highlight ${out}`} strokeWidth="2" />
      <path d="M14 88Q10 68 24 56 34 48 36 32L60 42Q60 54 57 62 54 76 63 88Z" className={`fill-accent ${out}`} />
      <path d="M16 87Q13 69 26 58 36 50 38 38 34 66 24 87Z" {...lit(0.18)} />
      <g className={css["dragon-chest"]}>
        <path d="M58 46Q59 55 56 62 53 76 62 87H45Q38 74 44 62 49 54 49 46Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M47 55Q53 58 58 54M43 64Q50 68 55 64M41 73Q49 77 55 73M42 82Q51 85 59 81" className={`fill-none ${out}`} strokeWidth="1.5" />
        <path d="M49 47Q49 55 44 63 39 74 45 87H49Q44 74 48 64 52 56 52 47Z" {...dim(0.2)} />
      </g>
      <path d="M27 64q3 3 6 0M22 72q3 3 6 0M31 71q3 3 6 0M26 80q3 3 6 0M34 57q3 3 6 0" className={`fill-none ${out}`} strokeWidth="1.5" opacity=".55" />
      {/* The fire on its way up */}
      <ellipse cx="51" cy="80" rx="6" ry="8" className={`fill-surface ${css["dragon-glow"]}`} stroke="none" />

      <g className={css["dragon-head"]} style={at(30, 85)}>
        <g className={`${css["dragon-fire"]} ${css.left}`}>
          <g className={`${css["dragon-flicker"]} ${css.left}`}>
            <path d="M74 49Q84 34 104 33 98 40 112 41 103 46 116 52 104 54 109 63 98 60 96 67 84 65 74 49Z" className={`fill-highlight ${out}`} />
            <path d="M77 49Q87 39 98 40 94 45 103 48 95 51 98 57 87 58 77 49Z" className="fill-surface" stroke="none" />
          </g>
        </g>
        {/* Horn and ear on the far side */}
        <path d="M50 17Q46 6 36-2 34 10 42 20Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M50 17Q46 6 36-2 34 10 42 20Z" {...dim(0.35)} />
        <path d="M34 30L16 24 22 33 9 36 20 41 12 50 34 45Z" className={`fill-accent ${out} ${css["dragon-ear"]}`} style={at(100, 50)} />
        <path d="M32 34L20 29M31 37L15 37M32 41L18 46" className="stroke-highlight" strokeWidth="1.5" />

        <g className={css["dragon-jaw"]} style={at(5, 10)}>
          <path d="M40 41L78 46Q82 53 72 57 54 60 42 52Z" className={`fill-accent ${out}`} />
          <path d="M46 53Q58 59 74 55 80 52 78 48L74 52Q60 55 46 53Z" {...dim(0.28)} />
          <path d="M48 43L76 47Q70 51 60 50Z" className="fill-highlight" stroke="none" />
        </g>
        <path d="M30 34Q28 17 46 14 56 13 63 21 68 25 78 24 90 25 91 34 91 43 80 44L54 45Q50 52 42 52 31 48 30 34Z" className={`fill-accent ${out}`} />
        <path d="M34 28Q38 17 48 17 56 17 61 24 68 29 80 27L86 30Q70 34 60 30 48 24 34 28Z" {...lit(0.2)} />
        <path d="M89 37Q87 42 80 42L54 43Q49 50 42 50 35 48 33 41 44 46 54 39 74 40 89 37Z" {...dim(0.25)} />
        <path d="M58 44L61 51 64 44M76 44L79 50.5 82 43.5" className={`fill-surface ${out}`} strokeWidth="1.5" />
        <path d="M36 35q3 3 6 0M35 42q3 3 6 0M43 41q3 3 6 0" className={`fill-none ${out}`} strokeWidth="1.5" opacity=".55" />
        <ellipse cx="83" cy="30" rx="2.5" ry="2" className="fill-ink" stroke="none" />
        <path d="M79 27q4-3 8 0" className={`fill-none ${out}`} strokeWidth="1.5" />
        {/* The eye, its lid and a heavy brow */}
        <path d="M46 28Q54 22 65 32 56 39 48 35 45 32 46 28Z" className={`fill-surface ${out}`} strokeWidth="2" />
        <circle cx="56" cy="31" r="4.5" className="fill-highlight stroke-ink" strokeWidth="1.5" />
        <ellipse cx="56.5" cy="31" rx="1.5" ry="4" className="fill-ink" stroke="none" />
        <circle cx="54.5" cy="29" r="1.2" className="fill-surface" stroke="none" />
        <g className={css["dragon-lid"]}>
          <path d="M46 28Q54 22 65 32 56 39 48 35 45 32 46 28Z" className={`fill-accent ${out}`} strokeWidth="2" />
          <path d="M47 33Q56 38 64 32" className={`fill-none ${out}`} strokeWidth="2.5" />
        </g>
        <path d="M42 25Q52 17 67 30L65 32Q54 23 43 29Z" className={`fill-accent ${out} ${css["dragon-brow"]}`} strokeWidth="2" />
        {/* The near horn */}
        <path d="M46 16Q36 13 30 5 27 0 18-3 18 14 36 24Z" className={`fill-highlight ${out}`} />
        <path d="M20 0Q21 13 36 22L39 20Q25 13 20 0Z" {...dim(0.25)} />
        <path d="M25 11Q28 9 29 5M30 17Q34 14 35 11M36 21Q40 18 41 15" className={`fill-none ${out}`} strokeWidth="1.5" />
        <g className={css["dragon-smoke"]}>
          <circle cx="87" cy="22" r="4" className={`fill-surface ${out}`} strokeWidth="1.5" />
          <circle cx="93" cy="17" r="5.5" className={`fill-surface ${out}`} strokeWidth="1.5" />
          <circle cx="88" cy="11" r="4" className={`fill-surface ${out}`} strokeWidth="1.5" />
        </g>
      </g>
    </g>
    {/* Claws over the edge of the book */}
    <path d="M50 86Q50 80 57 80 65 79 67 86L66 91 63 87 60 92 57 87 54 91Z" className={`fill-accent ${out}`} strokeWidth="2" />
    <path d="M64 87L66 92 67 86M57.5 88L60 93 62.5 88M51 87L54 92 56 88" className={`fill-surface ${out}`} strokeWidth="1.2" />
    <g className={`fill-highlight ${out}`} strokeWidth="1.5">
      <circle cx="100" cy="30" r="2.5" className={css["dragon-ember"]} />
      <circle cx="108" cy="62" r="2" className={css["dragon-ember-late"]} />
    </g>
  </>
);

export const clap = (
  <>
    <ellipse cx="53" cy="95" rx="34" ry="4" {...dim(0.18)} />
    <Boots right={css["clap-foot"]} />
    <g className={`${css["clap-body"]} ${css.feet}`}>
      <Tome ribbon={css["clap-ribbon"]}>
        <Cheeks />
        <g className={css["clap-shut"]}>
          <Chalk d="M35 34q7-10 14 0M55 34q7-10 14 0" />
        </g>
        <g className={css["clap-wide"]}>
          <Eye x={42} y={31} look={1} />
          <Eye x={62} y={31} look={-1} />
        </g>
        <path d="M36 21q5-5 10-1M58 20q5-4 10 1" className={`fill-none stroke-highlight ${css["clap-brows"]}`} />
        <g className={`${css["clap-mouth"]} ${css.top}`}>
          <path d="M39 42Q52 47 65 42 65 58 52 58T39 42Z" className={`fill-ink ${out}`} />
          <path d="M41 44.5Q52 48.5 63 44.5L62 48Q52 51 42 48Z" className="fill-surface" stroke="none" />
          <path d="M45 55Q52 49 59 55 52 60 45 55Z" className="fill-highlight" stroke="none" />
        </g>
      </Tome>
      <path d="M33 62L26 57M72 62L79 57M31 71H23M74 71H82M36 53L32 46M69 53L73 46" className={`stroke-highlight ${css["clap-spark"]}`} />
      <Both x={52.5}>
        <g className={css["clap-hand"]} style={at(28, 0)}>
          <Arm d="M19 52Q3 62 13 74 23 84 41 77" />
          <path d="M44 85Q36 83 37 75L38 65Q40 61 42.5 64.5L43 70 44 60Q46 56 48.5 59.5L48.5 69 50 58.5Q51 57 52 58.5V84Q49 87 44 85Z" className={`fill-surface ${out}`} strokeWidth="2" />
          <path d="M42 82Q47 84 50 81" className="fill-none stroke-muted" strokeWidth="1.5" />
        </g>
      </Both>
    </g>
  </>
);

export const heart = (
  <>
    <ellipse cx="53" cy="95" rx="34" ry="4" {...dim(0.18)} />
    <Boots />
    <g className={`${css["heart-body"]} ${css.feet}`}>
      <Tome ribbon={css["heart-ribbon"]}>
        <Cheeks />
        <g className={css["heart-wide"]}>
          <Eye x={42} y={31} look={1} />
          <Eye x={62} y={31} look={-1} />
        </g>
        <Heart x={42} y={31} size={1.05} className={css["heart-eye"]} />
        <Heart x={62} y={31} size={1.05} className={css["heart-eye"]} />
        <path d="M43 45Q52 54 61 45Z" className={`fill-surface ${out} ${css["heart-smile"]} ${css.top}`} strokeWidth="2" />
      </Tome>
      <Heart x={52.5} y={71} size={1.75} className={css["heart-big"]} />
      <Both x={52.5}>
        <g className={css["heart-hug"]}>
          <Arm d="M19 52Q2 60 10 71 18 79 32 74" />
          <Fist />
        </g>
      </Both>
    </g>
    <Heart x={10} y={32} size={0.7} className={css["heart-float"]} />
    <Heart x={96} y={26} size={0.9} className={css["heart-float-late"]} />
    <Heart x={60} y={-2} size={0.6} className={css["heart-float-last"]} />
  </>
);

export const king = (
  // Drawn a little smaller, to leave room for the crown.
  <g transform="translate(6 12) scale(0.87)">
    <ellipse cx="52" cy="96" rx="44" ry="4" {...dim(0.18)} />
    <g className={css["king-cape"]} style={at(50, 0)}>
      <path d="M26 26Q4 56 4 92 52 98 100 92 100 56 82 26Z" className={`fill-accent ${out}`} />
      <path d="M30 28Q12 60 15 90L4 91Q5 58 26 26Z" {...lit(0.18)} />
      <path d="M82 30Q90 58 88 91L100 90Q98 56 82 28Z" {...dim(0.3)} />
      <path d="M4 86Q52 92 100 86V93Q52 100 4 93Z" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M10 89v2M21 90v2M88 90v2M96 89v2" className={out} strokeWidth="2.5" />
    </g>
    <ellipse cx="34" cy="92" rx="11" ry="5.5" className={`fill-highlight ${out}`} strokeWidth="2.5" />
    <ellipse cx="60" cy="92" rx="11" ry="5.5" className={`fill-highlight ${out}`} strokeWidth="2.5" />
    <path d="M31 90v4M37 90v4M57 90v4M63 90v4" className={out} strokeWidth="1.5" />
    <g className={`${css["king-body"]} ${css.feet}`}>
      <path d="M26 72Q20 90 28 91H66Q74 90 68 72Z" className={`fill-highlight ${out}`} />
      <path d="M36 74Q34 88 47 89 60 88 58 74Z" {...lit(0.45)} />
      <g className={css["king-hip"]}>
        <Arm d="M27 76Q4 72 6 84 12 92 24 88" sleeve="stroke-highlight" />
        <g transform="translate(-9 14)"><Fist /></g>
      </g>
      {/* The mane, then the ears and face on top of it */}
      <path d="M47 4Q58 0 65 9 77 9 78 21 88 27 84 38 91 48 82 56 82 68 70 70 63 80 53 75 47 82 41 75 31 80 24 70 12 68 12 56 3 48 10 38 6 27 16 21 17 9 29 9 36 0 47 4Z" className={`fill-muted ${out}`} />
      <path d="M29 12Q14 20 13 40 12 56 22 66 18 44 29 12Z" {...lit(0.18)} />
      <path d="M78 34Q82 58 62 74 78 70 80 56 86 46 78 34Z" {...dim(0.28)} />
      <path d="M17 34l6 3M15 48l7-1M22 62l5-4M77 34l-6 3M79 48l-7-1M72 62l-5-4M39 72l2-5M55 72l-2-5" className={out} strokeWidth="2" opacity=".5" />
      <Both x={47}>
        <circle cx="24" cy="23" r="7.5" className={`fill-highlight ${out}`} strokeWidth="2.5" />
        <circle cx="24.5" cy="23.5" r="3.5" className="fill-muted" stroke="none" />
      </Both>
      <path d="M47 17Q71 17 71 41 71 67 47 67T23 41Q23 17 47 17Z" className={`fill-highlight ${out}`} strokeWidth="2.5" />
      <path d="M69 44Q68 65 48 65 62 60 64 40Z" {...dim(0.16)} />
      <g transform="translate(-5 1)">
        <path d="M37 25q5-3 11 1M57 26q5-4 11-1" className={`fill-none ${out} ${css["king-brows"]}`} strokeWidth="2.5" />
        <g className={css["king-eyes"]}>
          <Eye x={42} y={35} look={1} />
          <Eye x={62} y={35} look={1} />
        </g>
      </g>
      <path d="M47 50Q40 46 34 51 31 59 39 62 44 63 47 60 50 63 55 62 63 59 60 51 54 46 47 50Z" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M40 47H54Q54 51 47 54 40 51 40 47Z" className={`fill-ink ${out}`} strokeWidth="1.5" />
      <path d="M47 53V57Q42 61 38 57M47 57Q54 62 60 54" className={`fill-none ${out}`} strokeWidth="2.2" />
      <path d="M38 53h.1M37 56h.1M55 53h.1" className={out} strokeWidth="1.8" />
      <g transform="translate(-5 1)">
        <g className={css["king-shades"]}>
          <path d="M29 28H75V34H72Q71 46 62 46 54 46 53 36H51Q50 46 42 46 33 46 32 34H29Z" className={`fill-ink ${out}`} />
          <path d="M35 32H49L48 36Q42 33 35 36ZM55 32H69L69 36Q62 33 56 36Z" {...lit(0.25)} />
          <path d="M37 41L44 32M58 41L65 32" className={`stroke-surface ${css["king-gleam"]}`} strokeWidth="2.5" />
        </g>
      </g>
      <g className={css["king-crown"]}>
        <path d="M23 6L19-13 33-3 47-17 61-3 75-13 71 6Q47 13 23 6Z" className={`fill-highlight ${out}`} />
        <path d="M61-3L75-13 71 6Q64 9 55 10 61 4 61-3Z" {...dim(0.2)} />
        <path d="M23-7L27 4M47-11L42 4" className="stroke-surface" strokeWidth="2" />
        <path d="M23 6Q47 13 71 6L70 13Q47 20 24 13Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <circle cx="47" cy="13" r="3.5" className={`fill-accent ${out}`} strokeWidth="1.5" />
        <circle cx="33" cy="11.5" r="2.2" className={`fill-surface ${out}`} strokeWidth="1.5" />
        <circle cx="61" cy="11.5" r="2.2" className={`fill-surface ${out}`} strokeWidth="1.5" />
        <circle cx="19" cy="-14" r="3" className={`fill-surface ${out}`} strokeWidth="2" />
        <circle cx="47" cy="-18" r="3.5" className={`fill-accent ${out}`} strokeWidth="2" />
        <circle cx="75" cy="-14" r="3" className={`fill-surface ${out}`} strokeWidth="2" />
      </g>
    </g>
    <g className={css["king-staff"]}>
      <path d="M97 34V93" className={out} strokeWidth="7" />
      <path d="M97 34V93" className="stroke-highlight" strokeWidth="3" />
      <circle cx="97" cy="27" r="7.5" className={`fill-accent ${out}`} strokeWidth="2.5" />
      <path d="M92 25Q93 21 97 21" className="fill-none stroke-surface" strokeWidth="1.5" />
      <path d="M90 34H104" className={out} strokeWidth="5" />
      <Arm d="M69 77Q88 80 97 62" sleeve="stroke-highlight" />
      <path d="M92 54Q97 51 103 55 105 59 103 65 97 69 92 65 90 59 92 54Z" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M98 57H104M98 61H104" className={out} strokeWidth="1.5" />
    </g>
    <path d="M12 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM88 0l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" className={`fill-highlight ${out} ${css["king-spark"]}`} strokeWidth="1.5" />
  </g>
);

export const wow = (
  <>
    <ellipse cx="50" cy="98" rx="36" ry="3" {...dim(0.18)} />
    <path d="M20 88H82V97H20Q14 97 14 92.5T20 88Z" className={`fill-accent ${out}`} />
    <path d="M22 90.5H82V94.5H22Q20 92.5 22 90.5Z" className={`fill-surface ${out}`} strokeWidth="1.5" />
    <g className={`${css["wow-body"]} ${css.feet}`}>
      <path d="M18 3L38 15Q50 12 62 15L82 3Q87 20 81 35 85 46 84 58 82 89 50 89T16 58Q15 46 19 35 13 20 18 3Z" className={`fill-muted ${out}`} />
      <path d="M21 8L37 17Q26 28 24 46 22 66 32 80 18 72 18 56 17 46 21 36 17 22 21 8Z" {...lit(0.2)} />
      <path d="M79 8Q82 24 78 36 84 60 74 76 66 87 50 87 74 74 74 46 74 28 64 17Z" {...dim(0.28)} />
      <path d="M31 62Q50 54 69 62 72 86 50 87 28 86 31 62Z" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M36 70q4 4 8 0q4 4 8 0q4 4 8 0M40 77q4 4 8 0q4 4 8 0" className="fill-none stroke-muted" strokeWidth="1.8" />
      <path d="M43 13L50 25 57 13" className={`fill-none ${out}`} strokeWidth="2" opacity=".5" />
      <Both x={50}>
        <g className={css["wow-wing"]} style={at(90, 0)}>
          <path d="M20 47Q4 56 7 80 12 78 14 74 17 80 21 80 22 74 24 72Q28 60 20 47Z" className={`fill-muted ${out}`} />
          <path d="M20 47Q28 60 24 72 22 74 21 80 16 78 14 74 20 62 20 47Z" {...dim(0.35)} />
          <path d="M18 55Q12 62 12 70" className="fill-none stroke-surface" strokeWidth="1.5" opacity=".5" />
        </g>
      </Both>
      <g className={css["wow-eyes"]}>
        <Both x={50}>
          <circle cx="35" cy="39" r="14" className={`fill-surface ${out}`} strokeWidth="2.5" />
          <circle cx="36" cy="39" r="9" className="fill-highlight stroke-ink" strokeWidth="1.5" />
          <circle cx="36" cy="39" r="4.5" className="fill-ink" stroke="none" />
          <circle cx="33" cy="35.5" r="2.2" className="fill-surface" stroke="none" />
        </Both>
      </g>
      <g className={css["wow-lid"]}>
        <Both x={50}>
          <path d="M21 40Q21 25 35 25T49 40Q35 45 21 40Z" className={`fill-muted ${out}`} strokeWidth="2" />
        </Both>
      </g>
      <g className={`${css["wow-beak"]} ${css.top}`}>
        <path d="M43 52H57L53 66Q50 69 47 66Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M46.5 62Q50 58 53.5 62L52 66Q50 67.5 48 66Z" className="fill-highlight" stroke="none" />
      </g>
      <path d="M50 44Q58 48 57 55L50 58 43 55Q42 48 50 44Z" className={`fill-highlight ${out}`} strokeWidth="2" />
      <path d="M47 50Q48 47 50 46.5" className="fill-none stroke-surface" strokeWidth="1.5" />
      <g className={css["wow-glasses"]}>
        <Both x={50}>
          <circle cx="35" cy="39" r="16.5" className={`fill-none ${out}`} strokeWidth="6" />
          <circle cx="35" cy="39" r="16.5" className="fill-none stroke-highlight" strokeWidth="2.8" />
          <path d="M25 34Q27 29 32 27" className="fill-none stroke-surface" strokeWidth="2" />
        </Both>
      </g>
      <Both x={50}>
        <path d="M36 88Q35 84 38 85 40 83 41.5 85 44 84 44 88L43 92 40.5 89 38 92Z" className={`fill-highlight ${out}`} strokeWidth="1.8" />
      </Both>
    </g>
    <Both x={50}>
      <path d="M8 40Q0 34 4 22 12 28 8 40ZM8 40L5 28" className={`fill-surface ${out} ${css["wow-feather"]}`} strokeWidth="1.5" />
    </Both>
  </>
);

export const fire = (
  <>
    <ellipse cx="50" cy="97" rx="38" ry="3.5" {...dim(0.18)} />
    <g className={`${css["fire-body"]} ${css.feet}`}>
      <path d="M79 86Q96 80 95 90 91 98 77 94" className={`fill-none ${out}`} strokeWidth="7" />
      <path d="M79 86Q96 80 95 90 91 98 77 94" className="fill-none stroke-accent" strokeWidth="3" />
      <g className={`${css["fire-flame"]} ${css.feet}`}>
        <g className={`${css.flicker} ${css.feet}`}>
          <path d="M52-6Q58 8 69 17 76 28 68 38 61 46 50 46T32 38Q24 28 32 16 34 22 39 23 38 8 52-6Z" className={`fill-highlight ${out}`} />
          <path d="M69 17Q76 28 68 38 61 46 50 46 64 38 62 26 60 14 52 4 60 11 69 17Z" {...dim(0.16)} />
          <path d="M51 13Q56 22 61 28 63 37 57 41 50 45 43 41 37 36 41 28 44 30 46 29 46 20 51 13Z" className="fill-surface" stroke="none" />
          <path d="M50 44V35" className={out} strokeWidth="3" />
        </g>
      </g>
      <path d="M31 46Q50 39 69 46V87H31Z" className={`fill-surface ${out}`} />
      <path d="M58 44Q66 44 68 47V86H56Q62 70 58 44Z" {...dim(0.16)} />
      <path d="M36 58V80" className="stroke-paper" strokeWidth="3" />
      <path d="M31 46Q50 39 69 46V53Q67 62 63 54 59 48 56 53 55 61 51 60 47 60 47 53 44 48 40 54 39 67 35 66 31 66 31 56Z" className={`fill-paper ${out}`} strokeWidth="2" />
      <ellipse cx="50" cy="45.5" rx="13" ry="2.5" {...dim(0.2)} />
      <path d="M66 58Q68.5 63 66 65 63 63 66 58Z" className={`fill-paper ${out} ${css["fire-drip"]}`} strokeWidth="1.5" />
      <Eye x={42} y={67} r={5} look={0.8} />
      <Eye x={58} y={67} r={5} look={-0.8} />
      <g className={css["fire-brows"]}>
        <path d="M34 58L48 64M66 58L52 64" className={out} strokeWidth="4.5" />
      </g>
      <g className={`${css["fire-mouth"]} ${css.top}`}>
        <path d="M40 75Q50 72 60 75L59 82Q50 86 41 82Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M42 75.5Q50 73.5 58 75.5V78H42ZM43 82V80H57V82Q50 84.5 43 82Z" className="fill-surface" stroke="none" />
        <path d="M46 75V78M50 74.5V78M54 75V78M46.5 80V83M50 80V84M53.5 80V83" className={out} strokeWidth="0.8" />
      </g>
      <Both x={50}>
        <g className={css["fire-fist"]} style={at(100, 90)}>
          <Arm d="M31 70Q14 74 14 58" sleeve="stroke-surface" />
          <g transform="translate(-24 -20)"><Fist /></g>
        </g>
      </Both>
      <path d="M18 85Q50 79 82 85 80 97 66 97H34Q20 97 18 85Z" className={`fill-accent ${out}`} />
      <path d="M22 87Q34 84 44 84 28 88 30 95 23 93 22 87Z" {...lit(0.25)} />
      <path d="M78 87Q76 95 66 95H50Q68 92 78 87Z" {...dim(0.3)} />
      <path d="M20 86Q50 92 80 86" className="fill-none stroke-highlight" strokeWidth="1.8" />
    </g>
    <g className={`fill-highlight ${out}`} strokeWidth="1.5">
      <circle cx="18" cy="26" r="2.8" className={css["fire-ember"]} />
      <circle cx="83" cy="22" r="3.2" className={css["fire-ember-late"]} />
      <circle cx="28" cy="8" r="2" className={css["fire-ember-late"]} />
    </g>
  </>
);

export const cry = (
  <>
    <path d="M2 94Q6 87 22 89 40 85 62 89 90 86 98 93 98 99 78 99 50 102 24 99 2 100 2 94Z" className={`fill-surface ${out} ${css["cry-puddle"]}`} strokeWidth="2" />
    <g className={`${css["cry-body"]} ${css.feet}`}>
      <g className={css["cry-quill"]} style={at(0, 100)}>
        <path d="M56 28Q60 4 88-6 92 14 66 28Z" className={`fill-surface ${out}`} />
        <path d="M58 28Q70 8 88-6 92 14 66 28Z" {...dim(0.15)} />
        <path d="M58 30Q68 10 86-3M66 15L64 7M71 9L71 2M69 17L78 16M75 9L84 9" className={`fill-none ${out}`} strokeWidth="1.5" />
      </g>
      <path d="M38 30H62V38Q84 42 84 62V80Q84 92 72 92H28Q16 92 16 80V62Q16 42 38 38Z" className={`fill-accent ${out}`} />
      <path d="M18 65Q27 60 36 65T54 65 72 65 82 63V80Q82 90 72 90H28Q18 90 18 80Z" className={`fill-ink ${css["cry-ink"]}`} stroke="none" opacity=".55" />
      <path d="M21 64Q21 48 36 43L39 46Q28 51 27 64V76Q21 76 21 70Z" {...lit(0.4)} />
      <path d="M79 58Q80 50 72 46" className="fill-none stroke-surface" strokeWidth="2" opacity=".4" />
      <path d="M32 24H68V33H32Z" className={`fill-highlight ${out}`} />
      <path d="M56 25.5H66.5V31.5H56Z" {...dim(0.22)} />
      <path d="M36 27.5H48" className="stroke-surface" strokeWidth="2" />
      <Eye x={36} y={61} r={9} look={1} />
      <Eye x={64} y={61} r={9} look={-1} />
      <path d="M29 65Q36 72 43 65M57 65Q64 72 71 65" className={`fill-none stroke-muted ${css["cry-well"]}`} strokeWidth="2.5" />
      <g className={css["cry-lids"]}>
        <Chalk d="M28 62q8 6 16 0M56 62q8 6 16 0" />
      </g>
      <g className={css["cry-brows"]}>
        <Chalk d="M25 50L41 44M75 50L59 44" />
      </g>
      <g className={`${css["cry-mouth"]} ${css.feet}`}>
        <path d="M37 86Q39 73 50 73T63 86Q50 81 37 86Z" className={`fill-ink ${out}`} strokeWidth="2.5" />
        <path d="M44 82Q50 76 56 82 50 80 44 82Z" className="fill-highlight" stroke="none" />
      </g>
      <Both x={50}>
        <g className={`${css["cry-stream"]} ${css.top}`}>
          <path d="M28 68Q32 71 38 70 37 82 34 92 25 95 20 91 27 82 28 68Z" className={`fill-surface ${out}`} strokeWidth="2" />
          <path d="M33 74Q32 84 28 90" className="fill-none stroke-line" strokeWidth="2" />
        </g>
      </Both>
    </g>
    <g transform="translate(8 58)"><Tear className={css["cry-drop-left"]} /></g>
    <g transform="translate(92 58)"><Tear className={css["cry-drop-right"]} /></g>
  </>
);

export const worm = (
  <>
    <ellipse cx="50" cy="100" rx="48" ry="3" {...dim(0.18)} />
    <g className={`${css["worm-body"]} ${css.feet}`}>
      <path d="M48 84Q36 76 44 63 55 52 53 38" className={`fill-none ${out}`} strokeWidth="28" />
      <path d="M48 84Q36 76 44 63 55 52 53 38" className="fill-none stroke-highlight" strokeWidth="22" />
      <path d="M58 82Q47 76 53 66 63 55 61 44" className={`fill-none ${out}`} strokeWidth="5" opacity=".18" />
      <path d="M36 72Q34 66 38 60" className="fill-none stroke-surface" strokeWidth="3" />
      <path d="M33 79Q42 84 52 78M34 66Q43 72 53 69M42 54Q51 60 62 56" className={`fill-none ${out}`} strokeWidth="1.8" />
      <g className={css["worm-head"]} style={at(45, 85)}>
        <circle cx="54" cy="28" r="19" className={`fill-highlight ${out}`} />
        <path d="M62 11Q74 18 72 32 68 46 52 46 66 38 66 26 66 17 62 11Z" {...dim(0.18)} />
        <ellipse cx="42" cy="37" rx="3.5" ry="2" className="fill-surface" stroke="none" opacity=".7" />
        <g className={css["worm-open"]}>
          <Eye x={64} y={27} r={6.5} look={1} />
        </g>
        <circle cx="64" cy="27" r="7" {...lit(0.45)} />
        <path d="M59 28q5-6 10 0" className={`fill-none ${out} ${css["worm-wink"]}`} />
        <Eye x={46} y={27} r={6.5} look={1} />
        <circle cx="46" cy="27" r="8.5" className={`fill-none ${out}`} strokeWidth="4.5" />
        <circle cx="64" cy="27" r="8.5" className={`fill-none ${out}`} strokeWidth="4.5" />
        <circle cx="46" cy="27" r="8.5" className="fill-none stroke-accent" strokeWidth="2" />
        <circle cx="64" cy="27" r="8.5" className="fill-none stroke-accent" strokeWidth="2" />
        <g className={`${css["worm-mouth"]} ${css.top}`}>
          <path d="M47 38Q56 42 65 37 65 46 56 46T47 38Z" className={`fill-ink ${out}`} strokeWidth="2" />
          <path d="M53 39.5H59V42.5H53Z" className="fill-surface" stroke="none" />
        </g>
        {/* Top of its class */}
        <g className={css["worm-cap"]}>
          <path d="M40 9V17Q54 23 68 17V9Z" className={`fill-accent ${out}`} strokeWidth="2.5" />
          <path d="M54-6L82 5 54 15 26 5Z" className={`fill-accent ${out}`} />
          <path d="M54-3L36 4.5 42 7 60 0Z" {...lit(0.2)} />
          <path d="M54 5L76 8V20" className="fill-none stroke-highlight" strokeWidth="2.2" />
          <path d="M73 19H79L80 27H72Z" className={`fill-highlight ${out}`} strokeWidth="1.5" />
        </g>
      </g>
      {/* Its lunch: a page with a bite out of it */}
      <g className={css["worm-lunch"]}>
        <path d="M70 46Q73 49 76 46 78 50 82 47L96 50 92 74 68 70Z" className={`fill-surface ${out}`} strokeWidth="2.5" />
        <path d="M74 55L90 58M73 60L89 63M72 65L83 67" className="stroke-muted" strokeWidth="1.5" />
        <path d="M66 62Q70 58 74 61 77 63 74 66 71 69 66 67Z" className={`fill-surface ${out}`} strokeWidth="2" />
      </g>
    </g>
    <path d="M0 77V98Q30 93 50 101 70 93 100 98V77Z" className={`fill-accent ${out}`} />
    <path d="M50 82Q30 70 4 74V93Q30 89 50 98 70 89 96 93V74Q70 70 50 82Z" className={`fill-surface ${out}`} />
    <path d="M50 82Q58 77 68 75V90Q58 92 50 98Z" {...dim(0.14)} />
    <path d="M50 83V98" className={out} strokeWidth="2" />
    <path d="M11 79q16-2 30 5M11 84q16-2 30 5M89 79q-16-2-30 5M89 84q-16-2-30 5" className="fill-none stroke-muted" strokeWidth="1.8" />
    <Page x={14} y={52} className={css["worm-crumb"]} />
    <Page x={22} y={28} className={css["worm-crumb-late"]} />
  </>
);

export const quill = (
  <>
    <ellipse cx="42" cy="98" rx="24" ry="3" {...dim(0.18)} />
    <path d="M22 86Q84 88 104 14 78 62 22 86Z" className={`fill-ink ${css["quill-slash"]}`} stroke="none" />
    <g className={`${css["quill-body"]} ${css.feet}`}>
      <path d="M30 48Q10 50-3 76 6 74 10 80 18 74 23 80 30 72 40 70Z" className={`fill-accent ${out} ${css["quill-cape"]}`} style={at(100, 10)} />
      <path d="M30 50Q18 56 10 78M34 56Q26 62 23 78" className={`fill-none ${out}`} strokeWidth="1.5" />
      <path d="M36 85Q14 66 21 38L27 40 24 31Q30 12 46 4L49 10 51 1Q62-5 72-5 74 14 68 27L61 28 66 33Q60 46 57 54L51 54 54 60Q50 72 43 84Z" className={`fill-surface ${out}`} />
      <path d="M40 86Q42 50 70-3 74 14 68 27L61 28 66 33Q60 46 57 54L51 54 54 60Q50 72 43 84Z" {...dim(0.14)} />
      <path d="M40 88Q40 46 69-2" className={`fill-none ${out}`} strokeWidth="2.5" />
      <path d="M41 66L28 56M42 72L31 66M50 28L38 18M55 19L49 10M43 62L52 56M58 14L66 14" className="stroke-muted" strokeWidth="1.5" />
      {/* The mask and a proud moustache */}
      <path d="M22 32Q40 24 62 31 62 43 53 43 46 43 43 38 38 45 30 44 22 43 22 32Z" className={`fill-ink ${out}`} strokeWidth="2" />
      <path d="M23 33L10 28M23 36L9 38" className={out} strokeWidth="4" />
      <circle cx="33" cy="37" r="4.5" className="fill-surface" stroke="none" />
      <circle cx="53" cy="36" r="4.5" className="fill-surface" stroke="none" />
      <circle cx="35" cy="37" r="2.4" className="fill-ink" stroke="none" />
      <circle cx="55" cy="36" r="2.4" className="fill-ink" stroke="none" />
      <path d="M26 31L39 34M61 29L48 33" className={`stroke-highlight ${css["quill-brows"]}`} strokeWidth="2.5" />
      <path d="M43 49Q36 45 25 49 21 48 22 44 19 52 28 54 38 55 43 51 48 55 58 52 66 49 63 42 63 47 59 47 49 44 43 49Z" className={`fill-ink ${css["quill-beard"]}`} stroke="none" />
      <path d="M40 57Q44 60 48 56" className={`fill-none ${out}`} strokeWidth="2" />
      <path d="M34 82H46L40 99Z" className={`fill-highlight ${out}`} strokeWidth="2.5" />
      <path d="M40 87V95" className={out} strokeWidth="1.5" />
      <path d="M37 84L38.5 90" className="stroke-surface" strokeWidth="1.5" />
      <g className={css["quill-arm"]} style={at(0, 90)}>
        <path d="M69 62L112 41" className={out} strokeWidth="5.5" />
        <path d="M69 62L110 42" className="stroke-surface" strokeWidth="2.2" />
        <Arm d="M50 66Q58 72 66 64" sleeve="stroke-surface" />
        <path d="M66 52Q78 52 77 66 71 68 69 62 64 58 66 52Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M69 55Q73 56 74 61" className="fill-none stroke-surface" strokeWidth="1.5" />
        <path d="M60 60Q64 56 69 59 73 63 70 68 64 72 60 68Z" className={`fill-surface ${out}`} strokeWidth="2" />
        <path d="M65 62H70M65 65.5H70" className={out} strokeWidth="1.5" />
      </g>
    </g>
    <path d="M104 24l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" className={`fill-highlight ${out} ${css["quill-ting"]}`} strokeWidth="1.5" />
  </>
);

export const ghost = (
  <>
    <ellipse cx="50" cy="99" rx="26" ry="2.5" className={`fill-ink ${css["ghost-shadow"]}`} stroke="none" opacity=".18" />
    <g className={`${css["ghost-body"]} ${css.feet}`}>
      <Both x={50}>
        <g className={css["ghost-arm"]} style={at(100, 80)}>
          <path d="M26 58Q6 58 3 38 2 30 7 32L9 37 10 29Q13 25 15 29L16 36 19 31Q23 29 22 35 21 42 30 44Z" className={`fill-surface ${out}`} />
          <path d="M26 56Q12 55 8 44" className="fill-none stroke-line" strokeWidth="2.5" />
        </g>
      </Both>
      <path d="M20 90V46Q20 7 50 7T80 46V90Q75 81 69 88 61 97 55 87 50 80 45 87 39 97 31 88 25 81 20 90Z" className={`fill-surface ${out}`} />
      <path d="M62 11Q78 20 78 46V84Q74 81 69 86 63 92 58 88 70 70 70 44 70 24 62 11Z" {...dim(0.14)} />
      <path d="M27 46Q27 22 40 15" className="fill-none stroke-paper" strokeWidth="4" />
      <path d="M31 80V74M50 82V77M68 80V73" className="stroke-line" strokeWidth="2.5" />
      <g className={css["ghost-eyes"]}>
        <Both x={50}>
          <ellipse cx="38" cy="35" rx="7" ry="10" className="fill-ink" stroke="none" />
          <ellipse cx="38" cy="41" rx="3.5" ry="2.5" className="fill-muted" stroke="none" />
        </Both>
        <circle cx="36" cy="30" r="2.8" className="fill-surface" stroke="none" />
        <circle cx="60" cy="30" r="2.8" className="fill-surface" stroke="none" />
      </g>
      <path d="M29 22Q33 17 39 19M71 22Q67 17 61 19" className={`fill-none ${out} ${css["ghost-brows"]}`} />
      <ellipse cx="28" cy="49" rx="4" ry="2.5" className="fill-highlight" stroke="none" />
      <ellipse cx="72" cy="49" rx="4" ry="2.5" className="fill-highlight" stroke="none" />
      <g className={`${css["ghost-mouth"]} ${css.top}`}>
        <path d="M37 51Q50 46 63 51 65 70 50 70T37 51Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M41 50.5L44.5 55 48 50ZM52 50L55.5 55 59 50.5Z" className="fill-surface" stroke="none" />
        <path d="M44 63Q50 57 56 63V74Q50 80 44 74Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M50 64V71" className={out} strokeWidth="1.5" />
      </g>
      <g>
        <path d="M66 78Q86 76 98 66 98 74 104 77 90 86 68 86Z" className={`fill-accent ${out} ${css["ghost-scarf"]} ${css.left}`} strokeWidth="2.5" />
        <path d="M19 74Q34 82 44 81M56 81Q68 81 81 74" className={`fill-none ${out}`} strokeWidth="10" />
        <path d="M19 74Q34 82 44 81M56 81Q68 81 81 74" className="fill-none stroke-accent" strokeWidth="5.5" />
      </g>
    </g>
    <path d="M8 16L2 9M92 16L98 9M22 4L19-4M78 4L81-4" className={`stroke-muted ${css["ghost-shock"]}`} strokeWidth="3.5" />
  </>
);

export const boom = (
  <>
    <ellipse cx="50" cy="97" rx="38" ry="3" {...dim(0.18)} />
    <g className={css["boom-blast"]}>
      <path d="M50-8l9 17 17-13 1 21 21-4-10 19 18 10-19 8 7 19-21-4-4 20-18-14-16 14-7-20-21 4 7-19-19-8 18-10-10-19 21 4 1-21 17 13Z" className={`fill-highlight ${out}`} />
      <path d="M50 10l6 12 12-8v14l14 1-9 10 9 10-14 2-2 13-15-7-15 7-2-13-14-2 9-10-9-10 14-1V14l12 8Z" className="fill-surface" stroke="none" />
      <path d="M24 12L18 2M84 8L90-2M4 50H-6M98 54L108 58" className={out} strokeWidth="3.5" />
    </g>
    <g className={`${css["boom-body"]} ${css.feet}`}>
      <g className={css["boom-after"]}>
        <path d="M22 52L10 38 26 42 24 26 38 38 48 24 56 38 70 24 70 40 88 36 78 52Z" className={`fill-surface ${out}`} />
        <path d="M28 50L22 40M38 48L34 38M50 48V34M62 48L67 36M72 48L80 40" className="stroke-muted" strokeWidth="1.8" />
        <path d="M70 24L70 40 88 36 78 52H60Q68 40 70 24Z" {...dim(0.16)} />
      </g>
      <path d="M24 48H76Q82 48 82 54V88Q82 94 76 94H24Q18 94 18 88V54Q18 48 24 48Z" className={`fill-accent ${out}`} />
      <path d="M30 50H62Q42 56 36 78L30 84Z" {...lit(0.16)} />
      <path d="M80 62V88Q80 92 76 92H44Q74 86 80 62Z" {...dim(0.32)} />
      <path d="M24 49.5H28V92.5H24Q19.5 92.5 19.5 88V54Q19.5 49.5 24 49.5Z" {...dim(0.38)} />
      <path d="M19 58H28M19 84H28" className="stroke-highlight" strokeWidth="2.5" />
      <path d="M29 49V93" className={out} strokeWidth="1.5" />
      <path d="M72 49.5H77Q80.5 49.5 80.5 54V59ZM72 92.5H77Q80.5 92.5 80.5 88V83Z" className={`fill-highlight ${out}`} strokeWidth="1.5" />
      <g className={css["boom-before"]}>
        <path d="M16 41H84V50H16Z" className={`fill-accent ${out}`} />
        <path d="M20 43.5H50" className="stroke-surface" strokeWidth="2" opacity=".4" />
        <path d="M52 40Q50 26 62 26 74 26 72 14" className={`fill-none ${out}`} strokeWidth="6" />
        <path d="M52 40Q50 26 62 26 74 26 72 14" className="fill-none stroke-surface" strokeWidth="2.5" />
        <path d="M72 1l3 8 8-2-5 7 5 7-8-2-3 8-3-8-8 2 5-7-5-7 8 2Z" className={`fill-highlight ${out} ${css["boom-fuse"]}`} strokeWidth="2" />
        <Eye x={43} y={66} r={8} look={1} />
        <Eye x={65} y={66} r={8} look={1} />
        <Chalk d="M48 83q3-4 6 0t6 0" />
      </g>
      <g className={css["boom-after"]}>
        <Both x={54}>
          <circle cx="43" cy="67" r="9" className={`fill-surface ${out}`} strokeWidth="2" />
          <path d="M43 67q3-3 4 1-1 5-6 3-5-5 1-10 7-1 8 5" className={`fill-none ${out} ${css["boom-dizzy"]}`} strokeWidth="2" />
        </Both>
        <path d="M46 84Q54 78 62 84 63 90 54 90T46 84Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M55 86Q61 85 61 92 58 96 55 92Z" className={`fill-highlight ${out}`} strokeWidth="1.8" />
        <path d="M34 54Q38 52 40 56 37 59 33 58ZM70 80Q75 78 76 83 72 86 69 84ZM33 80Q36 79 36 82 33 83 33 80Z" {...dim(0.6)} />
        <path d="M34 55L46 58M74 55L62 58" className="stroke-highlight" strokeWidth="2.8" />
      </g>
    </g>
    <Page x={12} y={24} className={css["boom-page-left"]} />
    <Page x={90} y={20} className={css["boom-page-right"]} />
    <Page x={50} y={2} className={css["boom-page-up"]} />
    <g className={css["boom-smoke"]}>
      <circle cx="40" cy="18" r="7" className={`fill-line ${out}`} strokeWidth="2" />
      <circle cx="52" cy="10" r="9" className={`fill-line ${out}`} strokeWidth="2" />
      <circle cx="62" cy="19" r="6" className={`fill-line ${out}`} strokeWidth="2" />
    </g>
  </>
);

export const mic = (
  // Drawn a little smaller, to leave room for the headphones and the arm.
  <g transform="translate(-4 11) scale(0.87)">
    <ellipse cx="60" cy="96" rx="46" ry="4" {...dim(0.18)} />
    <path d="M30 74L4 88 8 95 34 92Z" className={`fill-muted ${out}`} />
    <path d="M30 82L8 92" className={out} strokeWidth="1.5" />
    <g className={css["mic-foot"]} style={at(100, 100)}>
      <path d="M38 88V93M38 93L29 96M38 93L37 97M38 93L45 96" className={out} strokeWidth="5.5" />
      <path d="M38 88V93M38 93L29 96M38 93L37 97M38 93L45 96" className="stroke-highlight" strokeWidth="2.5" />
    </g>
    <path d="M58 88V93M58 93L51 96M58 93L59 97M58 93L67 96" className={out} strokeWidth="5.5" />
    <path d="M58 88V93M58 93L51 96M58 93L59 97M58 93L67 96" className="stroke-highlight" strokeWidth="2.5" />
    <g className={`${css["mic-body"]} ${css.feet}`}>
      <path d="M45 4Q30-2 30-14 40-13 43-6 43-17 52-20 56-12 53-6 58-15 68-14 67-1 52 5Z" className={`fill-highlight ${out}`} strokeWidth="2.5" />
      <path d="M48 0Q74 1 75 34 82 90 48 90 14 90 21 34 22 1 48 0Z" className={`fill-accent ${out}`} />
      <path d="M26 30Q27 8 44 3 34 12 32 34 28 60 34 84 18 74 26 30Z" {...lit(0.18)} />
      <path d="M72 40Q78 84 52 88 68 78 67 42Z" {...dim(0.26)} />
      <ellipse cx="48" cy="75" rx="15" ry="13" className="fill-highlight" stroke="none" />
      <path d="M41 71q3 3 6 0M50 71q3 3 6 0M45 78q3 3 6 0" className={`fill-none ${out}`} strokeWidth="1.5" opacity=".5" />
      <path d="M18 34Q16-6 48-6T78 34" className={`fill-none ${out}`} strokeWidth="9" />
      <path d="M18 34Q16-6 48-6T78 34" className="fill-none stroke-surface" strokeWidth="4.5" />
      {/* The bare white cheeks of a macaw */}
      <path d="M48 26Q38 18 28 25 23 40 32 48 42 50 48 42 54 50 64 48 73 40 68 25 58 18 48 26Z" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M28 43l5 1M30 46.5l4 .5M68 43l-5 1M66 46.5l-4 .5" className="stroke-accent" strokeWidth="1.5" />
      <g transform="translate(-4 0)">
        <Eye x={42} y={32} look={2.5} />
        <Eye x={62} y={32} look={2.5} />
        {/* Heavy lids: it knows it was good */}
        <g className={css["mic-lids"]}>
          <path d="M34 32Q34 24 42 24T50 32ZM54 32Q54 24 62 24T70 32Z" className={`fill-accent ${out}`} strokeWidth="2" />
        </g>
        <path d="M35 19L47 21" className={out} strokeWidth="2.5" />
        <path d="M57 18Q63 12 70 16" className={`fill-none ${out} ${css["mic-brow"]}`} strokeWidth="2.5" />
      </g>
      <g className={css["mic-smirk"]}>
        <path d="M42 53Q44 62 52 60L55 52Z" className={`fill-muted ${out}`} strokeWidth="2" />
        <path d="M58 53Q64 53 66 47" className={`fill-none ${out}`} strokeWidth="2.2" />
      </g>
      <g className={`${css["mic-mouth"]} ${css.top}`}>
        <path d="M38 47Q36 70 48 71 60 70 58 47Z" className={`fill-ink ${out}`} strokeWidth="2.5" />
        <path d="M42 64Q48 57 54 64 48 70 42 64Z" className="fill-highlight" stroke="none" />
      </g>
      <path d="M37 45Q39 37 48 37T59 45Q60 54 51 61 47 63 48 57 38 55 37 45Z" className={`fill-highlight ${out}`} strokeWidth="2.5" />
      <path d="M41 45Q43 40 48 40" className="fill-none stroke-surface" strokeWidth="2" />
      <path d="M44 45h.1M52 45h.1" className={out} strokeWidth="2.2" />
      {[17, 79].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="25" width="12" height="22" rx="5" className={`fill-muted ${out}`} strokeWidth="2.5" />
          <path d={`M${x - 2} 30V42`} className="stroke-surface" strokeWidth="1.5" opacity=".6" />
        </g>
      ))}
      <path d="M22 51Q4 62 8 84L17 80 20 88 27 80 33 82Q38 60 22 51Z" className={`fill-muted ${out}`} strokeWidth="2.5" />
      <path d="M22 51Q8 60 9 72 20 78 33 70 32 58 22 51Z" className={`fill-highlight ${out}`} strokeWidth="2" />
      <path d="M22 51Q10 57 11 63 20 68 31 61 28 54 22 51Z" className={`fill-accent ${out}`} strokeWidth="2" />
      <g className={css["mic-arm"]} style={at(0, 90)}>
        <path d="M73 52Q88 52 98 40L113 31Q119 33 113 39L120 40Q122 46 114 47L118 52Q115 58 106 56 94 72 75 70Z" className={`fill-muted ${out}`} strokeWidth="2.5" />
        <path d="M73 52Q87 52 96 42 106 46 104 57 92 70 75 70Z" className={`fill-highlight ${out}`} strokeWidth="2" />
        <path d="M73 52Q82 52 88 48 96 54 93 64 85 70 75 70Z" className={`fill-accent ${out}`} strokeWidth="2" />
      </g>
    </g>
    <path d="M88 82L82 77M97 76L96 69M114 78L119 72M120 88L127 86" className={`stroke-highlight ${css["mic-thud"]}`} />
    <g className={css["mic-drop"]}>
      <g transform="translate(104 87) rotate(68) scale(1.25)">
        <path d="M-4-2H4L2.5 15Q0 17-2.5 15Z" className={`fill-muted ${out}`} strokeWidth="2" />
        <path d="M-1.5 2L-1 12" className="stroke-surface" strokeWidth="1.2" opacity=".6" />
        <circle cy="-9" r="7.5" className={`fill-surface ${out}`} strokeWidth="2" />
        <path d="M-6-12L3-3M-3-15L6-6M6-12L-3-3M3-15L-6-6" className="stroke-muted" strokeWidth="1" />
        <path d="M-5.5-2.5H5.5" className="stroke-highlight" strokeWidth="3" />
      </g>
    </g>
  </g>
);

export const sleuth = (
  <>
    <ellipse cx="48" cy="97" rx="38" ry="4" {...dim(0.18)} />
    <g className={css["sleuth-tail"]} style={at(0, 90)}>
      <path d="M68 90Q100 94 97 74 95 64 88 69" className={`fill-none ${out}`} strokeWidth="10" />
      <path d="M68 90Q100 94 97 74 95 64 88 69" className="fill-none stroke-muted" strokeWidth="5.5" />
    </g>
    <g className={`${css["sleuth-body"]} ${css.feet}`}>
      {/* A travelling coat with a short cape */}
      <path d="M22 97Q20 76 38 70H58Q76 76 74 97Z" className={`fill-accent ${out}`} />
      <path d="M26 96Q25 78 40 72L34 96Z" {...lit(0.16)} />
      <path d="M48 76V96" className={out} strokeWidth="1.5" />
      <path d="M52 84h.1M52 91h.1" className="stroke-highlight" strokeWidth="4" />
      <path d="M20 88Q22 72 40 70H56Q74 72 76 88 62 92 48 82 34 92 20 88Z" className={`fill-accent ${out}`} strokeWidth="2.5" />
      <path d="M50 83Q63 91 74 87 72 76 62 72 62 82 50 83Z" {...dim(0.28)} />
      <path d="M36 74Q48 84 60 74L57 81Q48 87 39 81Z" className={`fill-highlight ${out}`} strokeWidth="2" />

      <g className={css["sleuth-head"]} style={at(50, 100)}>
        <g className={css["sleuth-ears"]}>
          <Both x={48}>
            <path d="M28 40L6 27 15 58Z" className={`fill-muted ${out}`} />
            <path d="M23 42L11 33 17 50Z" className="fill-highlight" stroke="none" opacity=".75" />
          </Both>
        </g>
        <path d="M48 32Q81 32 81 55 81 78 48 78T15 55Q15 32 48 32Z" className={`fill-muted ${out}`} />
        <path d="M19 55Q18 38 40 36 26 44 25 62 21 60 19 55Z" {...lit(0.2)} />
        <path d="M79 58Q77 75 50 76 70 70 74 48 79 50 79 58Z" {...dim(0.3)} />
        <path d="M16 60l9 1M18 66l8-2M80 60l-9 1M78 66l-8-2" className={out} strokeWidth="2.5" opacity=".45" />
        <path d="M48 60Q39 54 32 62 30 72 41 73 46 74 48 71 50 74 55 73 66 72 64 62 57 54 48 60Z" className="fill-surface" stroke="none" />
        <path d="M44 58H52L48 63Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M48 63V66Q44 71 39 67M48 66Q52 71 57 67" className={`fill-none ${out}`} strokeWidth="2.2" />
        <path d="M26 64L4 60M26 69L6 73M70 64L92 60M70 69L90 73" className={out} strokeWidth="1.5" />
        <g className={css["sleuth-eyes"]}>
          {[34, 62].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="50" rx="7.5" ry="7" className={`fill-highlight ${out}`} strokeWidth="2" />
              <g className={css["sleuth-look"]}>
                <ellipse cx={x} cy="50" rx="2.6" ry="5.5" className="fill-ink" stroke="none" />
                <circle cx={x - 2.5} cy="47" r="1.6" className="fill-surface" stroke="none" />
              </g>
            </g>
          ))}
        </g>
        {/* The hat every detective wears: two peaks, and flaps tied on top */}
        <g className={`${css["sleuth-hat"]} ${css.feet}`}>
          <path d="M21 38Q22 7 48 7T75 38Z" className={`fill-accent ${out}`} />
          <path d="M31 14V36M42 8V34M54 8V34M65 14V36M25 21H71M22 31H74" className="stroke-highlight" strokeWidth="1.2" opacity=".55" />
          <path d="M24 34Q25 13 46 9 32 16 31 34Z" {...lit(0.18)} />
          <path d="M73 36Q72 12 52 8 64 18 64 35Z" {...dim(0.3)} />
          <path d="M10 41Q48 23 86 41 84 47 74 44 48 32 22 44 12 47 10 41Z" className={`fill-accent ${out}`} />
          <path d="M14 41Q48 26 82 41" className="fill-none stroke-highlight" strokeWidth="1.5" opacity=".7" />
          <path d="M48 7Q36-4 35 5 36 12 48 7 60 12 61 5 60-4 48 7Z" className={`fill-highlight ${out}`} strokeWidth="2" />
          <circle cx="48" cy="7" r="3" className={`fill-highlight ${out}`} strokeWidth="2" />
        </g>
      </g>
    </g>
    <path d="M92 24L97 17M99 32L107 29M84 18L84 10" className={`stroke-highlight ${css["sleuth-aha"]}`} />
    {/* The glass, and a very large eye behind it */}
    <g className={css["sleuth-glass"]}>
      <path d="M77 66L91 84" className={`fill-none ${out}`} strokeWidth="9" />
      <path d="M77 66L91 84" className="fill-none stroke-muted" strokeWidth="4.5" />
      <circle cx="66" cy="51" r="19" className={`fill-highlight ${out}`} />
      <circle cx="66" cy="51" r="14.5" className={`fill-surface ${out}`} strokeWidth="2" />
      <g className={css["sleuth-big"]}>
        <circle cx="66" cy="51" r="12" className="fill-highlight" stroke="none" />
        <ellipse cx="65" cy="51" rx="4.2" ry="10" className="fill-ink" stroke="none" />
        <circle cx="61" cy="45" r="3" className="fill-surface" stroke="none" />
      </g>
      <path d="M55 45Q58 39 64 38" className="fill-none stroke-surface" strokeWidth="2.5" />
      <path d="M79 73Q84 68 89 72 95 71 95 77 97 83 91 85 84 88 80 82 77 78 79 73Z" className={`fill-muted ${out}`} strokeWidth="2.5" />
      <path d="M83 78l5-3M85 82l6-3" className={out} strokeWidth="1.5" />
    </g>
  </>
);
