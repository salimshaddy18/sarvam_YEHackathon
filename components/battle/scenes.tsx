import type { Game } from "@/lib/battle/shared";
import css from "./arena.module.css";
import { Figure } from "./Emote";
import fun from "./fun.module.css";

// The drawings on the stage of the Battle page. arena.module.css moves them.

const line = {
  strokeWidth: 4,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const wood = "fill-(--wood)";

/** Beams of light, as one path. */
export function beams(x: number, y: number, count: number, far: number) {
  return Array.from({ length: count }, (_, i) => {
    const at = (turn: number) => {
      const angle = (turn / count) * Math.PI * 2;
      return `${Math.round(x + far * Math.cos(angle))} ${Math.round(y + far * Math.sin(angle))}`;
    };
    return `M${x} ${y}L${at(i)} ${at(i + 0.5)}Z`;
  }).join("");
}

/** A dot for every bulb or star, as one path. */
const dots = (at: number[][], size: number) =>
  at.map(([x, y]) => `M${x - size} ${y}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0Z`).join("");
const stars = [[170, 210], [250, 330], [330, 150], [400, 260], [470, 120], [540, 200], [735, 130], [800, 230], [900, 330], [1060, 270], [1130, 150], [300, 450], [1010, 440]];
// Up the left side of the arch, over the top and down the right side
const bulbs = Array.from({ length: 25 }, (_, i) => {
  if (i < 6 || i > 18) return [i < 6 ? 258 : 1022, 640 - (i < 6 ? i : 24 - i) * 52];
  const angle = ((i - 5) / 14) * Math.PI;
  return [Math.round(640 - 382 * Math.cos(angle)), Math.round(380 - 280 * Math.sin(angle))];
});

export type Place = "beams" | "night" | "desk" | "show";
const walls: Record<Place, React.ReactNode> = {
  beams: (
    <>
      <path className="fill-surface" d={beams(640, 400, 18, 1000)} />
      <circle cx={640} cy={400} r={215} strokeWidth={4} className="fill-paper stroke-ink" />
    </>
  ),
  // A night sky, and the light of one lamp
  night: (
    <>
      <path className="fill-(--deep)" d="M0 0H1280V670H0Z" />
      <path className="fill-ink" opacity={0.35} d="M0 0H1280V670H0Z" />
      <path className="fill-(--trim)" d={dots(stars, 4)} />
      <path className="fill-(--trim)" d="M1000 130a46 46 0 1 0 44 60a38 38 0 0 1-44-60Z" />
      <path className="fill-(--tint)" d="M560 0H720L1010 670H270Z" />
    </>
  ),
  // Light that falls through a blind
  desk: (
    <path
      className="fill-surface"
      d={Array.from({ length: 9 }, (_, i) => `M0 ${i * 120 - 40}L1280 ${i * 120 - 330}V${i * 120 - 276}L0 ${i * 120 + 14}Z`).join("")}
    />
  ),
  // The beams again, under an arch of bulbs. Phones only see the beams.
  show: (
    <>
      <path className="fill-surface" d={beams(640, 400, 18, 1000)} />
      <path
        className="fill-accent stroke-ink"
        strokeWidth={4}
        d="M236 700V380A404 302 0 0 1 1044 380V700H1000V380A360 258 0 0 0 280 380V700Z"
      />
      <path className="fill-(--trim) stroke-ink" strokeWidth={3} d={dots(bulbs, 11)} />
    </>
  ),
};

/** The wall and the wooden floor. */
export const Backdrop = ({ place = "beams" }: { place?: Place }) => (
  <>
    <svg aria-hidden viewBox="0 0 1280 670" preserveAspectRatio="xMidYMid slice" className={css.sun}>
      <path className="fill-(--tint)" d="M0 0H1280V670H0Z" />
      {walls[place]}
      {/* In the evening the lights behind the fighters go down. */}
      <path className="fill-(--shade)" d="M0 0H1280V670H0Z" />
    </svg>
    <svg aria-hidden viewBox="0 0 1280 160" preserveAspectRatio="none" className={css.floor}>
      <path className="fill-(--wood)" d="M0 0H1280V160H0Z" />
      <path
        className="fill-none stroke-ink"
        strokeWidth={3}
        opacity={0.45}
        d="M0 42H1280M0 96H1280M180 0L140 42M470 0L450 42M810 0L830 42M1100 0L1140 42M320 42L270 96M640 42V96M960 42L1010 96M110 96L40 160M500 96L470 160M780 96L810 160M1170 96L1240 160"
      />
    </svg>
  </>
);

/** The curtain that hangs at the left. The right one is its mirror. */
export const SideCurtain = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 260 700" preserveAspectRatio="none" className={`stroke-ink ${className}`} {...line}>
    <path className="fill-accent" d="M-10-10H260C250 170 190 300 70 380 110 480 120 600 126 720H-10Z" />
    <path
      className="fill-(--deep) stroke-none"
      d="M40 0H78C76 150 62 270 34 352ZM128 0H170C160 140 120 250 60 340 100 240 122 130 128 0ZM214 0H240C224 120 180 220 110 310 170 220 202 120 214 0ZM10 400H34L52 700H20ZM66 410L84 700H104L92 480Z"
    />
    <path className="fill-(--trim)" d="M-10 356C30 356 60 366 84 384L76 404C50 390 24 384-10 384Z" />
  </svg>
);

export const Valance = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 1280 118" preserveAspectRatio="none" className={`fill-none stroke-ink ${className}`} {...line}>
    {Array.from({ length: 8 }, (_, i) => (
      <g key={i} transform={`translate(${i * 160})`}>
        <path className="fill-accent" d="M0-6H160V62Q80 140 0 62Z" />
        <path className="fill-(--deep) stroke-none" d="M34 0H52L64 98 50 94ZM108 0H126L112 94 98 98Z" />
        <path className="stroke-(--trim)" strokeWidth={9} d="M2 58Q80 134 158 58" />
      </g>
    ))}
  </svg>
);

/** An old stage microphone on its stand. */
export const Microphone = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 100 260" className={`overflow-visible stroke-ink ${className}`} {...line}>
    <path className="fill-(--trim)" d="M46 92H54V240H46Z" />
    <path className="fill-(--deep)" d="M14 254Q16 236 50 236T86 254Z" />
    <path className="fill-none" strokeWidth={5} d="M18 46V60Q18 92 50 92T82 60V46" />
    <rect className="fill-line" x={26} y={4} width={48} height={76} rx={24} />
    <path className="fill-accent" d="M26 38H74V50H26Z" />
    <path className="fill-none" strokeWidth={3} d="M38 8V38M50 4V38M62 8V38M38 50V76M50 50V80M62 50V76" />
  </svg>
);

/** For looking closely. */
export const Magnifier = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 160 220" className={`overflow-visible stroke-ink ${className}`} {...line}>
    <path className="fill-(--wood)" d="M96 124L112 116 152 200Q148 216 132 212Z" />
    <circle className="fill-(--trim)" cx={74} cy={68} r={64} />
    <circle className="fill-surface" cx={74} cy={68} r={48} />
    <path className="fill-none stroke-line" strokeWidth={8} d="M46 62Q50 42 68 36" />
  </svg>
);

const cloth = {
  g: "fill-accent",
  h: "fill-(--tint)",
  s: "fill-surface",
  m: "fill-muted",
  l: "fill-line",
};
type Spine = [width: number, height: number, cloth: keyof typeof cloth];
const shelves: [number, Spine[]][] = [
  [128, [[24, 76, "g"], [18, 66, "h"], [28, 82, "s"], [20, 60, "m"], [24, 74, "h"], [20, 84, "g"], [26, 64, "l"], [18, 78, "s"], [24, 70, "g"], [22, 80, "m"], [18, 62, "h"]]],
  [240, [[20, 84, "s"], [26, 74, "g"], [18, 66, "l"], [24, 86, "h"], [22, 70, "m"], [26, 80, "g"], [20, 62, "s"], [24, 84, "h"], [18, 72, "g"], [22, 78, "l"], [22, 66, "m"]]],
];

function Spines({ floor, books }: { floor: number; books: Spine[] }) {
  return books.map(([width, height, colour], i) => {
    const x = 74 + books.slice(0, i).reduce((sum, [wide]) => sum + wide + 2, 0);
    return (
      <g key={i} strokeWidth={3}>
        <rect x={x} y={floor - height} width={width} height={height} rx={2} className={cloth[colour]} />
        <path d={`M${x + 3} ${floor - height + 9}h${width - 6}M${x + 3} ${floor - 9}h${width - 6}`} strokeWidth={2} opacity={0.5} />
      </g>
    );
  });
}

const Mirror = ({ x, children }: { x: number; children: React.ReactNode }) => (
  <g transform={`translate(${x} 0) scale(-1 1)`}>{children}</g>
);

const Shout = ({ x, y, className, children }: { x: number; y: number; className: string; children: string }) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    // Longer words must stay inside their bubble.
    fontSize={children.length > 6 ? 24 : 32}
    className={`stroke-none font-serif font-medium ${className}`}
  >
    {children}
  </text>
);

type Words = { yes: string; no: string };

const backs: Record<Game, (words: Words) => React.ReactNode> = {
  // The lamp at a crowded shelf
  scribble: () => (
    <>
      <rect x={62} y={24} width={296} height={226} rx={6} className={wood} />
      <path className="fill-ink" d="M74 36H346V128H74ZM74 140H346V240H74Z" />
      {shelves.map(([floor, books]) => (
        <Spines key={floor} floor={floor} books={books} />
      ))}
    </>
  ),
  // Two sides shouting at each other
  topic: ({ yes, no }) => (
    <>
      <path className={wood} d="M20 250V196H172V250ZM248 250V196H400V250Z" />
      <path strokeWidth={3} opacity={0.4} d="M34 210H158M262 210H386" />
      <path className="fill-surface" d="M60 58Q60 14 116 14T172 58Q172 92 136 96L150 118 110 98Q60 98 60 58Z" />
      <path className="fill-accent" d="M360 42Q360 2 306 2T250 42Q250 76 288 80L276 102 314 82Q360 82 360 42Z" />
      <Shout x={116} y={66} className="fill-ink">{yes}</Shout>
      <Shout x={306} y={51} className="fill-on-accent">{no}</Shout>
    </>
  ),
  // A page full of lines, with one word that does not belong
  story: () => (
    <>
      <path className={wood} d="M108 20H312V34H108ZM108 238H312V252H108Z" />
      <path className="fill-surface" d="M118 34H302V238H118Z" />
      <path strokeWidth={5} opacity={0.35} d="M138 62H282M138 86H252M138 158H282M138 182H230M138 206H270" />
      <path className="fill-highlight" d="M160 104H262V140H160Z" transform="rotate(-4 211 122)" />
      <path strokeWidth={5} d="M174 124Q182 112 190 124T206 124 222 124 238 124 250 120" />
      <path strokeWidth={5} opacity={0.35} d="M138 122H150M272 122H284" />
    </>
  ),
  // A wrapped parcel nobody has opened
  guess: () => (
    <>
      <path className="fill-line" d="M116 84L226 62 306 84V238L196 256 116 236Z" />
      <path className={wood} d="M116 84L196 100V256L116 236Z" />
      <path className="fill-line" d="M196 100L306 84V238L196 256Z" />
      <path className="fill-accent" d="M244 93L262 90V246L244 249ZM150 91L164 94V248L150 244ZM150 91L250 70 268 74 164 94Z" />
      <path className="fill-accent" d="M206 78C160 20 120 40 150 70 166 84 190 82 206 78 230 20 290 26 262 62 250 78 226 80 206 78Z" />
      <circle cx={207} cy={77} r={11} className="fill-highlight" />
      <circle cx={253} cy={172} r={42} className="fill-highlight" />
      <text x={253} y={194} textAnchor="middle" fontSize={62} className="fill-ink stroke-none font-serif font-medium">
        ?
      </text>
    </>
  ),
  // A reading club round a lamp
  book: () => (
    <>
      <path className="fill-ink" d="M206 26H214V70H206Z" />
      <path className="fill-highlight" d="M160 112Q164 62 210 62T260 112Z" />
      <path className="fill-surface stroke-none" opacity={0.7} d="M170 112L96 236H324L250 112Z" />
      <ellipse cx={210} cy={226} rx={150} ry={24} className={wood} />
    </>
  ),
};

const fronts: Record<Game, React.ReactNode> = {
  scribble: <Figure kind="lamp" x={206} y={78} size={196} />,
  topic: (
    <>
      <Figure kind="mug" x={26} y={92} size={142} />
      <Mirror x={394}>
        <Figure kind="clock" x={0} y={92} size={142} />
      </Mirror>
    </>
  ),
  story: (
    <>
      <Figure kind="paper" x={8} y={112} size={132} />
      <Mirror x={412}>
        <Figure kind="lamp" x={0} y={104} size={136} />
      </Mirror>
    </>
  ),
  guess: (
    <>
      <Figure kind="globe" x={14} y={128} size={124} />
      <Figure kind="clock" x={302} y={134} size={112} />
    </>
  ),
  book: (
    <>
      <Figure kind="mug" x={26} y={92} size={126} />
      <Figure kind="clock" x={148} y={104} size={126} />
      <Mirror x={396}>
        <Figure kind="globe" x={0} y={92} size={126} />
      </Mirror>
    </>
  ),
};

/** An open book, with a game standing up out of its pages. `still` is for a
 * small picture that is already up. */
export const Scene = ({ game, words, still = false }: { game: Game; words: Words; still?: boolean }) => (
  <svg aria-hidden viewBox="0 0 420 306" className="block w-full overflow-visible fill-none stroke-ink" {...line}>
    <path className="fill-surface" d="M210 280Q110 246 14 272V252Q112 226 210 262 308 226 406 252V272Q310 246 210 280Z" />
    <path className="stroke-muted" strokeWidth={2} d="M210 262V280M30 262Q120 242 200 268M390 262Q300 242 220 268" />
    <path className="fill-accent" d="M4 276Q110 250 210 288 310 250 416 276V292Q310 266 210 304 110 266 4 292Z" />
    <g className={still ? "" : css.up}>{backs[game](words)}</g>
    <g className={still ? "" : `${css.up} ${css.late}`}>
      <g className={still ? "" : fun.live}>{fronts[game]}</g>
    </g>
  </svg>
);
