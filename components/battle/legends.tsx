import { Arm, at, Both, dim, Eye, Fist, lit, out } from "./cast";
import css from "./legends.module.css";

// The hardest emotes to earn, so they break the rules the others keep: they are
// bigger than their box, light up what is behind them and arrive with a bang.

/** A ring of spikes around 50 50. It looks the same after a full turn. */
const spikes = (count: number, far: number, near: number) =>
  `M${Array.from({ length: count * 2 }, (_, i) => {
    const angle = (i / count) * Math.PI;
    const reach = i % 2 ? near : far;
    return `${(50 + Math.sin(angle) * reach).toFixed(1)} ${(50 - Math.cos(angle) * reach).toFixed(1)}`;
  }).join("L")}Z`;

const Star = ({ x, y, r, className = "" }: { x: number; y: number; r: number; className?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>
    <path d="M0-1L.28-.28 1 0 .28.28 0 1-.28.28-1 0-.28-.28Z" className={`fill-highlight ${out} ${className}`} strokeWidth={1.5 / r} />
  </g>
);

/** Two rings that burst outwards. Only seen while it moves. */
const Blast = () => (
  <>
    <circle cx="50" cy="50" r="34" className={`fill-none stroke-highlight ${css.blast}`} strokeWidth="5" />
    <circle cx="50" cy="50" r="34" className={`fill-none stroke-line ${css["blast-late"]}`} strokeWidth="3" />
  </>
);

export const phoenix = (
  <>
    <path d={spikes(16, 62, 40)} className={`fill-line ${css.spin}`} stroke="none" opacity=".9" />
    <Blast />
    <g className={css.phoenix} style={at(50, 100)}>
      {/* Tail of three burning feathers */}
      <path d="M46 68Q24 82 22 104 30 100 33 95 34 102 38 106 48 92 50 72Z" className={`fill-muted ${out}`} />
      <path d="M54 68Q76 82 78 104 70 100 67 95 66 102 62 106 52 92 50 72Z" className={`fill-muted ${out}`} />
      <path d="M50 66Q38 86 44 102 48 106 50 112 52 106 56 102 62 86 50 66Z" className={`fill-highlight ${out}`} />
      <circle cx="50" cy="95" r="4" className={`fill-accent ${out}`} strokeWidth="2" />
      <Both x={50}>
        <g className={css.flap} style={at(100, 75)}>
          <path d="M44 58Q30 64 17 56L22 51Q4 50-8 35L1 34Q-13 21-14 3L-4 9Q-10-6-4-18 5 4 20 13 38 24 47 42Z" className={`fill-accent ${out}`} />
          <path d="M44 56Q32 58 24 50L28 46Q13 43 5 30L13 31Q3 20 2 7 13 20 26 26 39 32 46 44Z" className={`fill-muted ${out}`} strokeWidth="2" />
          <path d="M44 53Q36 53 31 46 21 41 17 29 29 35 46 46Z" className={`fill-highlight ${out}`} strokeWidth="2" />
          <path d="M-9 7Q-2 20 14 24" className="fill-none stroke-line" strokeWidth="2" />
        </g>
      </Both>
      <path d="M41 30Q31 18 36 4 41 10 44 14 41-4 52-18 53-4 57 6 61 2 62-4 69 14 59 30Z" className={`fill-muted ${out} ${css.flicker}`} style={at(50, 100)} />
      <path d="M44 30Q40 20 43 14 47 18 48 18 47 8 52 0 53 12 56 15 60 20 56 30Z" className={`fill-line ${css.flicker}`} style={at(50, 100)} stroke="none" />
      <path d="M50 24Q66 26 66 47 66 68 50 78 34 68 34 47 34 26 50 24Z" className={`fill-accent ${out}`} />
      <path d="M38 34Q42 27 50 27 41 36 41 50 41 62 46 72 36 62 36 47 36 39 38 34Z" {...lit(0.25)} />
      <path d="M50 54Q59 56 58 63 55 71 50 74 45 71 42 63 41 56 50 54Z" className="fill-highlight" stroke="none" />
      <path d="M46 61q4 4 8 0M47 66q3 3 6 0" className={`fill-none ${out}`} strokeWidth="1.5" />
      <Both x={50}>
        <path d="M36 37L48 43Q47 50 41 49 36 46 36 37Z" className={`fill-line ${out}`} strokeWidth="2" />
        <circle cx="43" cy="45" r="2" className="fill-ink" stroke="none" />
        <path d="M34 34L48 40" className={out} strokeWidth="3.5" />
      </Both>
      <path d="M44 46Q50 42 56 46 55 54 50 60 45 54 44 46Z" className={`fill-highlight ${out}`} strokeWidth="2.5" />
      <path d="M45 50Q50 53 55 50" className={`fill-none ${out}`} strokeWidth="1.5" />
    </g>
    {[[12, 74, 4], [88, 70, 3], [22, 92, 2.5], [80, 90, 4], [4, 58, 2.5], [97, 54, 3]].map(([x, y, r]) => (
      <circle key={x} cx={x} cy={y} r={r} className={`fill-highlight ${out} ${css.ember}`} strokeWidth="1.5" />
    ))}
  </>
);

const Tentacle = ({ d }: { d: string }) => (
  <>
    <path d={d} className={`fill-none ${out}`} strokeWidth="14" />
    <path d={d} className="fill-none stroke-accent" strokeWidth="9" />
    <path d={d} className="fill-none stroke-highlight" strokeWidth="3.6" strokeDasharray=".1 6" />
  </>
);

export const kraken = (
  <>
    <path d={spikes(14, 66, 44)} className={`fill-line ${css["spin-back"]}`} stroke="none" opacity=".5" />
    <Blast />
    <ellipse cx="50" cy="94" rx="60" ry="11" className={`fill-muted ${out}`} />
    <path d="M2 93Q26 86 50 87T98 93M14 99Q34 95 52 96T86 99" className="fill-none stroke-line" strokeWidth="2" />
    <g className={css.kraken} style={at(50, 100)}>
      <g className={css.grab} style={at(100, 80)}>
        {/* Somebody's ship */}
        <g transform="translate(2 6) rotate(-16)">
          <path d="M-14 0H16L10 10H-9Z" className={`fill-muted ${out}`} strokeWidth="2.5" />
          <path d="M1 0V-24" className={out} strokeWidth="3" />
          <path d="M3-23Q18-16 15-4H3ZM-1-20Q-11-13-10-4H-1Z" className={`fill-surface ${out}`} strokeWidth="2" />
        </g>
        <Tentacle d="M36 68Q8 74-2 52-10 28 6 18 18 14 18 25" />
      </g>
      <g className={css["grab-late"]} style={at(0, 80)}>
        <Tentacle d="M64 68Q92 74 102 50 108 26 94 14 82 8 80 19" />
      </g>
      <Tentacle d="M32 78Q8 92-8 78-16 66-6 62" />
      <Tentacle d="M68 78Q92 92 108 78 116 66 106 62" />
      <path d="M50-14Q86-14 84 26 84 48 71 62 72 82 50 84 28 82 29 62 16 48 16 26 14-14 50-14Z" className={`fill-accent ${out}`} />
      <path d="M22 28Q20-6 46-9 30 0 29 28 29 46 38 60 22 48 22 28Z" {...lit(0.22)} />
      <path d="M79 18Q84 48 62 72 56 80 50 82 70 80 69 62 86 44 79 18Z" {...dim(0.3)} />
      <path d="M64-3h.1M72 5h.1M61 5h.1" className="stroke-highlight" strokeWidth="5" />
      {/* One eye is never enough */}
      <g className={css.stare}>
        <circle cx="50" cy="25" r="17" className={`fill-highlight ${out}`} />
        <circle cx="50" cy="25" r="12.5" className="fill-line" stroke="none" />
        <ellipse cx="50" cy="25" rx="3.6" ry="11" className="fill-ink" stroke="none" />
        <circle cx="44" cy="18" r="3.4" className="fill-surface" stroke="none" />
      </g>
      <path d="M31 12Q50-2 69 12" className={`fill-none ${out}`} strokeWidth="4.5" />
      <Eye x={28} y={42} r={6.5} look={1} />
      <Eye x={72} y={42} r={6.5} look={-1} />
      <path d="M30 56Q50 46 70 56 69 76 50 76 31 76 30 56Z" className={`fill-ink ${out}`} />
      <path d="M32 55l4 8 4-10 5 9 5-10 5 10 5-9 4 10 4-8Q50 46 32 55ZM36 71l4-7 5 9 5-8 5 8 5-9 4 7Q50 79 36 71Z" className="fill-surface" stroke="none" />
      <Tentacle d="M40 82Q36 94 20 96" />
      <Tentacle d="M60 82Q64 94 80 96" />
    </g>
    {[[-6, 84], [16, 80], [84, 80], [106, 84]].map(([x, y]) => (
      <path key={x} d={`M${x} ${y}q5 7 0 9t0-9Z`} className={`fill-line ${out} ${css.ember}`} strokeWidth="1.5" />
    ))}
  </>
);

export const robot = (
  <>
    <path d={spikes(12, 64, 34)} className={`fill-highlight ${css.spin}`} stroke="none" opacity=".4" />
    <Blast />
    <ellipse cx="50" cy="101" rx="48" ry="5" {...dim(0.25)} />
    <g className={css.robot} style={at(50, 100)}>
      <Both x={50}>
        <path d="M32 84H47V96L50 101H24L30 95Z" className={`fill-accent ${out}`} />
        <path d="M31 91H46" className="stroke-highlight" strokeWidth="2.5" />
      </Both>
      <path d="M22 54H78L70 88H30Z" className={`fill-accent ${out}`} />
      <path d="M26 57H40L42 86H33Z" {...lit(0.2)} />
      <path d="M62 56H76L69 86H60Z" {...dim(0.3)} />
      <circle cx="50" cy="70" r="11" className={`fill-ink ${out}`} />
      <circle cx="50" cy="70" r="8" className={`fill-highlight ${css.glow}`} stroke="none" />
      <path d="M52 62L45 71H50L48 78 56 68H51Z" className={`fill-surface ${out}`} strokeWidth="1.5" />
      <Both x={50}>
        <g className={css.pound}>
          <path d="M8 66H20V82H8Z" className={`fill-line ${out}`} strokeWidth="2.5" />
          <path d="M8 72H20M8 77H20" className={out} strokeWidth="1.5" />
          <path d="M0 80Q12 74 26 80L28 95Q14 104-1 95Z" className={`fill-muted ${out}`} />
          <path d="M6 84V94M13 83V95M20 84V94" className={out} strokeWidth="2" />
        </g>
        <path d="M-4 46L22 40 28 62Q12 72-4 64Z" className={`fill-accent ${out}`} />
        <path d="M-6 44L-14 28 4 40ZM6 41L4 24 17 38Z" className={`fill-highlight ${out}`} strokeWidth="2.5" />
        <path d="M0 50L18 46" className="stroke-line" strokeWidth="3" />
      </Both>
      <g className={css.helmet}>
        <path d="M50 16L20-18 24 2 38 18ZM50 16L80-18 76 2 62 18Z" className={`fill-highlight ${out}`} />
        <path d="M30 12H70L78 26V44L64 57H36L22 44V26Z" className={`fill-line ${out}`} />
        <path d="M32 15H44L38 54 26 43V27Z" {...lit(0.4)} />
        <path d="M44 12L50-4 56 12V24H44Z" className={`fill-muted ${out}`} strokeWidth="2.5" />
        <path d="M25 26L46 31H54L75 26 72 41 54 43H46L28 41Z" className={`fill-ink ${out}`} />
        <path d="M30 31L45 35V39L32 38ZM70 31L55 35V39L68 38Z" className={`fill-highlight ${css.glow}`} stroke="none" />
        <path d="M39 48H61M42 53H58" className={out} strokeWidth="2.5" />
      </g>
    </g>
    {/* Beams from both eyes */}
    <g className={css.beam} style={at(100, 0)}>
      <path d="M37 33L-24 53-19 66 38 38Z" className={`fill-highlight ${out}`} strokeWidth="2" opacity=".95" />
      <path d="M36 35L-22 58" className="stroke-surface" strokeWidth="3.5" />
    </g>
    <g className={css.beam} style={at(0, 0)}>
      <path d="M63 33L124 53 119 66 62 38Z" className={`fill-highlight ${out}`} strokeWidth="2" opacity=".95" />
      <path d="M64 35L122 58" className="stroke-surface" strokeWidth="3.5" />
    </g>
  </>
);

export const wizard = (
  <>
    <path d={spikes(8, 64, 34)} className={`fill-muted ${css.spin}`} stroke="none" opacity=".35" />
    <path d={spikes(8, 50, 26)} className={`fill-line ${css["spin-back"]}`} stroke="none" opacity=".45" />
    <Blast />
    <path d="M-12 74Q-8 48 50 44T112 50" className="fill-none stroke-highlight" strokeWidth="2.5" />
    <g className={css.wizard}>
      <path d="M30 58Q12 74 6 98 18 94 24 100 34 95 42 101 50 96 58 101 66 95 76 100 82 94 94 98 88 74 70 58Z" className={`fill-accent ${out}`} />
      <path d="M30 60Q16 74 10 95L20 94Q22 74 34 60Z" {...lit(0.2)} />
      <path d="M70 60Q84 74 90 95L78 96Q78 74 66 60Z" {...dim(0.35)} />
      <path d="M16 88h.1M27 78h.1M74 78h.1M84 89h.1M30 92h.1M70 91h.1" className="stroke-highlight" strokeWidth="3.5" />
      <Both x={50}>
        <Arm d="M28 66Q10 74 6 60" />
        <circle cx="6" cy="57" r="5.5" className={`fill-line ${out}`} strokeWidth="2" />
      </Both>
      {/* No face, only eyes in the dark */}
      <path d="M28 28H72Q74 56 50 58 26 56 28 28Z" className={`fill-ink ${out}`} />
      <g className={css.glow}>
        <path d="M33 38L46 42Q44 49 38 47ZM67 38L54 42Q56 49 62 47Z" className="fill-highlight" stroke="none" />
        <circle cx="41" cy="43" r="1.8" className="fill-surface" stroke="none" />
        <circle cx="59" cy="43" r="1.8" className="fill-surface" stroke="none" />
      </g>
      <path d="M26 44Q34 55 50 50 66 55 74 44 82 66 68 78 64 96 52 108 47 100 38 96 34 86 32 78 18 66 26 44Z" className={`fill-surface ${out}`} />
      <path d="M36 62Q34 78 46 92M50 58Q46 78 53 96M64 62Q66 76 58 90" className="fill-none stroke-line" strokeWidth="2.5" />
      <path d="M50 50Q42 46 34 54 26 58 22 52 28 66 40 62 48 60 50 54 52 60 60 62 72 66 78 52 74 58 66 54 58 46 50 50Z" className={`fill-surface ${out}`} strokeWidth="2.5" />
      <g className={css.hat} style={at(50, 100)}>
        <path d="M24 30Q36 18 36 2 40-18 64-24 82-26 88-10 76-16 68-6 66 14 76 30Z" className={`fill-accent ${out}`} />
        <path d="M30 29Q40 16 41 2 44-13 58-20 48-8 47 6 46 20 40 30Z" {...lit(0.22)} />
        <path d="M28 22Q50 30 73 22L77 32Q50 40 23 32Z" className={`fill-muted ${out}`} strokeWidth="2.5" />
        <path d="M8 33Q50 14 92 33 92 41 76 39 50 30 24 39 8 41 8 33Z" className={`fill-accent ${out}`} />
        <Star x={50} y={9} r={7} />
        <path d="M60-6h.1M44-4h.1M63 16h.1" className="stroke-line" strokeWidth="3.5" />
        <Star x={90} y={-6} r={8} />
      </g>
    </g>
    <path d="M-12 74Q-2 92 52 84T112 50" className="fill-none stroke-highlight" strokeWidth="2.5" />
    <g className={css.orb}>
      <circle cx="3" cy="38" r="12" className={`fill-muted ${out}`} />
      <path d="M-5 38Q0 28 8 33T8 44 0 41 4 37" className="fill-none stroke-surface" strokeWidth="2.5" />
    </g>
    <g className={css["orb-late"]}>
      <circle cx="97" cy="38" r="11" className={`fill-line ${out}`} />
      <path d="M82 43Q97 50 113 32" className={`fill-none ${out}`} strokeWidth="6" />
      <path d="M82 43Q97 50 113 32" className="fill-none stroke-highlight" strokeWidth="2.5" />
    </g>
    <Star x={14} y={6} r={7} className={css.twinkle} />
    <Star x={-8} y={18} r={4.5} className={css.twinkle} />
    <Star x={104} y={76} r={6} className={css.twinkle} />
    <Star x={-6} y={88} r={5} className={css.twinkle} />
  </>
);

export const whale = (
  <>
    <g className={css.spin}>
      <ellipse cx="50" cy="50" rx="64" ry="40" className="fill-muted" stroke="none" opacity=".45" transform="rotate(-24)" />
      <ellipse cx="50" cy="50" rx="52" ry="26" className="fill-highlight" stroke="none" opacity=".45" transform="rotate(-24)" />
      <ellipse cx="50" cy="50" rx="60" ry="34" className="fill-none stroke-line" strokeWidth="2.5" strokeDasharray=".1 7" transform="rotate(-24)" />
    </g>
    <Blast />
    <g className={css.whale}>
      {/* It breathes out stars */}
      <g className={css.spout} style={at(50, 100)}>
        <path d="M30 26Q32 10 18 6 10 6 10 13M31 26Q30 6 44 0 53-1 52 7" className={`fill-none ${out}`} strokeWidth="8" />
        <path d="M30 26Q32 10 18 6 10 6 10 13M31 26Q30 6 44 0 53-1 52 7" className="fill-none stroke-line" strokeWidth="4" />
        <Star x={30} y={-8} r={8} />
        <Star x={8} y={-4} r={5} />
        <Star x={56} y={-10} r={5} />
      </g>
      <g className={css.tail} style={at(0, 100)}>
        <path d="M72 50Q88 46 90 28 76 26 72 8 88 6 95 18 102 6 118 10 116 28 102 30 104 58 82 72Z" className={`fill-accent ${out}`} />
        <path d="M100 30Q102 54 84 68 96 50 95 30Z" {...dim(0.3)} />
      </g>
      <path d="M-8 56Q-8 26 32 24 68 22 84 48 90 58 84 68 64 88 30 86-8 84-8 56Z" className={`fill-accent ${out}`} />
      <path d="M-2 48Q4 30 32 28 50 28 62 36 30 32 10 44 2 50-2 48Z" {...lit(0.25)} />
      <path d="M-7 60Q14 70 40 66 66 64 86 58 88 64 82 69 62 88 30 86-4 84-7 60Z" className={`fill-surface ${out}`} />
      <path d="M8 69Q14 78 24 85M22 70Q30 78 42 85M38 69Q46 76 56 82M54 67Q60 72 68 76" className="fill-none stroke-line" strokeWidth="2.5" />
      {/* Stars under its skin */}
      <path d="M38 36L50 42 60 38 70 50M50 42L48 54" className="fill-none stroke-line" strokeWidth="1.5" />
      <path d="M38 36h.1M50 42h.1M60 38h.1M70 50h.1M48 54h.1" className="stroke-surface" strokeWidth="4.5" />
      <Eye x={17} y={50} r={8} look={-1.5} />
      <path d="M8 40Q16 36 25 41" className={`fill-none ${out}`} strokeWidth="2.5" />
      <path d="M-7 60Q4 66 14 64" className={`fill-none ${out}`} strokeWidth="3" />
      <path d="M40 68Q34 88 50 100 62 88 58 68Z" className={`fill-accent ${out}`} />
      <path d="M56 70Q58 86 50 97 53 84 50 70Z" {...dim(0.3)} />
      {/* Someone enjoying the ride */}
      <g className={css.rider}>
        <path d="M58 26Q56 16 66 15 77 15 77 27L70 33H61Z" className={`fill-surface ${out}`} strokeWidth="2.5" />
        <path d="M76 22Q84 18 84 9" className={`fill-none ${out}`} strokeWidth="7" />
        <path d="M76 22Q84 18 84 9" className="fill-none stroke-surface" strokeWidth="3" />
        <circle cx="67" cy="7" r="10" className={`fill-surface ${out}`} strokeWidth="2.5" />
        <path d="M60 8Q61 2 67 2T74 8Q73 12 67 12T60 8Z" className={`fill-ink ${out}`} strokeWidth="2" />
        <path d="M63 7Q64 5 67 5" className="fill-none stroke-line" strokeWidth="2" />
      </g>
    </g>
    <Star x={-10} y={26} r={6} className={css.twinkle} />
    <Star x={104} y={86} r={7} className={css.twinkle} />
    <Star x={2} y={96} r={5} className={css.twinkle} />
  </>
);

export const sun = (
  <>
    <path d={spikes(18, 68, 44)} className={`fill-line ${css["spin-back"]}`} stroke="none" opacity=".9" />
    <Blast />
    <g className={css.sun}>
      <path d={spikes(12, 60, 38)} className={`fill-muted ${out} ${css.spin}`} />
      <path d={spikes(12, 49, 34)} className={`fill-accent ${out} ${css["spin-back"]}`} />
      <g className={css.pound}>
        <Arm d="M22 60Q-4 66-4 44" />
        <g transform="translate(-41 -35)"><Fist /></g>
      </g>
      <g transform="translate(100 0) scale(-1 1)">
        <g className={css.pound}>
          <Arm d="M22 60Q-4 66-4 44" />
          <g transform="translate(-41 -35)"><Fist /></g>
        </g>
      </g>
      <circle cx="50" cy="50" r="33" className={`fill-highlight ${out}`} />
      <path d="M22 46Q24 24 48 20 32 30 31 50 31 66 42 80 22 70 22 46Z" {...lit(0.4)} />
      <path d="M79 42Q84 70 56 80 70 68 72 48Z" className="fill-accent" stroke="none" opacity=".6" />
      {/* The third eye opens for people who never miss a day */}
      <g className={css.stare}>
        <path d="M50 20Q59 26 50 38 41 26 50 20Z" className={`fill-line ${out}`} strokeWidth="2.5" />
        <circle cx="50" cy="29" r="3.5" className="fill-muted" stroke="none" />
        <circle cx="50" cy="29" r="1.5" className="fill-ink" stroke="none" />
      </g>
      <Eye x={37} y={46} r={8.5} look={1} />
      <Eye x={63} y={46} r={8.5} look={-1} />
      <path d="M26 36L44 40M74 36L56 40" className={out} strokeWidth="4" />
      <path d="M27 58Q50 66 73 58 72 79 50 80 28 79 27 58Z" className={`fill-ink ${out}`} />
      <path d="M30 60Q50 67 70 60L69 66Q50 72 31 66Z" className="fill-surface" stroke="none" />
      <path d="M38 63V68M46 64V70M54 64V70M62 63V68" className={out} strokeWidth="1.5" />
      <path d="M40 76Q50 68 60 76 50 81 40 76Z" className="fill-muted" stroke="none" />
    </g>
    {/* The moon was not ready for this */}
    <g className={css.moon}>
      <path d="M92 74Q80 82 86 95 94 106 107 99 95 98 94 88 93 80 92 74Z" className={`fill-surface ${out}`} strokeWidth="2.5" />
      <path d="M88 87h.1M87 93q2-2 4 0" className={`fill-none ${out}`} strokeWidth="2.2" />
      <path d="M104 82q4 5 0 7t0-7Z" className={`fill-line ${out}`} strokeWidth="1.5" />
    </g>
  </>
);
