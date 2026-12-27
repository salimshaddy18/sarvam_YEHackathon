import { Arm, at, Both, dim, Eye, Fist, lit, out } from "./cast";
import css from "./fun.module.css";

// The reading-room crew: the characters for empty screens, waiting, scenes and
// results. They are never emotes, and the emotes in cast.tsx are never used
// here, so an emote you unlock is something you see nowhere else.

const Shadow = () => <ellipse cx="51" cy="96" rx="32" ry="4" {...dim(0.18)} />;

const Feet = () => (
  <Both x={51}>
    <path d="M40 84V90Q27 88 27 95H45V84Z" className={`fill-muted ${out}`} strokeWidth="2" />
  </Both>
);

const mouths = {
  smile: <path d="M-7 0Q0 9 7 0Z" className={`fill-ink ${out}`} strokeWidth="2" />,
  grin: (
    <>
      <path d="M-11-1Q0 3 11-1 10 12 0 12T-11-1Z" className={`fill-ink ${out}`} strokeWidth="2" />
      <path d="M-8 1.5Q0 4 8 1.5L7 4.5Q0 6.5-7 4.5Z" className="fill-surface" stroke="none" />
    </>
  ),
  hm: <path d="M-5 3Q0-1 6 1" className={`fill-none ${out}`} />,
  sad: <path d="M-7 6Q0-3 7 6" className={`fill-none ${out}`} />,
  firm: <path d="M-7 0H7V6H-7ZM-2.5 0V6M2.5 0V6" className={`fill-surface ${out}`} strokeWidth="2" />,
};

/** Two eyes that blink, cheeks and a mouth. `brows` makes it brave. */
const Face = ({ x = 51, y, mouth, look = 0, brows }: { x?: number; y: number; mouth: keyof typeof mouths; look?: number; brows?: "brave" | "worried" }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={css["crew-eyes"]}>
      <Eye x={-9} y={0} r={6.5} look={look} />
      <Eye x={9} y={0} r={6.5} look={look} />
    </g>
    {brows && (
      <path
        d={brows === "brave" ? "M-17-10L-4-6M17-10L4-6" : "M-16-6L-6-11M16-6L6-11"}
        className={`fill-none ${out}`}
        strokeWidth="3.5"
      />
    )}
    <ellipse cx="-17" cy="9" rx="3.5" ry="2.2" className="fill-highlight" stroke="none" opacity=".6" />
    <ellipse cx="17" cy="9" rx="3.5" ry="2.2" className="fill-highlight" stroke="none" opacity=".6" />
    <g transform="translate(0 11)">{mouths[mouth]}</g>
  </g>
);

/** Hands on the hips at the left, a wave at the right. */
const Wave = () => (
  <g transform="translate(0 6)">
    <g transform="translate(2 0)">
      <Arm d="M26 56Q10 60 14 70 18 76 27 73" sleeve="stroke-muted" />
    </g>
    <g transform="translate(-2 0)">
      <g className={css["crew-wave"]} style={at(0, 100)}>
        <Arm d="M76 56Q92 54 92 38" sleeve="stroke-muted" />
        <circle cx="92" cy="35" r="6" className={`fill-surface ${out}`} strokeWidth="2" />
        <path d="M89 34v-6M92 33v-7M95 34v-6" className={out} strokeWidth="2" />
      </g>
    </g>
  </g>
);

const Guard = () => (
  <Both x={51}>
    <g className={css["crew-punch"]}>
      <Arm d="M32 60Q10 62 14 48" sleeve="stroke-muted" />
      <g transform="translate(-22 -27)">
        <Fist />
      </g>
    </g>
  </Both>
);

const Spark = ({ x, y, late = false }: { x: number; y: number; late?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0-7L2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" className={`fill-highlight ${out} ${css[late ? "crew-puff-late" : "crew-puff"]}`} strokeWidth="1.5" />
  </g>
);

const Body = ({ children }: { children: React.ReactNode }) => (
  <g className={`${css["crew-body"]} ${css.feet}`}>{children}</g>
);

export const lamp = (
  <>
    <Shadow />
    <path d="M27 48L8 94H94L75 48Z" className={`fill-highlight ${css["crew-glow"]}`} stroke="none" opacity=".3" />
    <path d="M22 94Q24 82 51 82T80 94Z" className={`fill-highlight ${out}`} />
    <path d="M60 83Q78 85 78 93H64Z" {...dim(0.2)} />
    <Body>
      <Arm d="M49 66Q30 62 28 76" sleeve="stroke-muted" />
      <circle cx="28" cy="77" r="5" className={`fill-surface ${out}`} strokeWidth="2" />
      <g className={css["crew-wave"]} style={at(0, 100)}>
        <Arm d="M53 68Q74 74 80 62" sleeve="stroke-muted" />
        <circle cx="81" cy="60" r="5.5" className={`fill-surface ${out}`} strokeWidth="2" />
      </g>
      <path d="M47 46H55V84H47Z" className={`fill-highlight ${out}`} strokeWidth="2" />
      <path d="M52 47H54V83H52Z" {...dim(0.25)} />
      <circle cx="51" cy="50" r="9" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M18 48Q20 8 51 8T84 48Q51 56 18 48Z" className={`fill-accent ${out}`} />
      <path d="M24 44Q27 14 50 12 34 20 32 46Z" {...lit(0.25)} />
      <path d="M66 12Q82 20 82 47L68 50Q76 30 66 12Z" {...dim(0.25)} />
      <path d="M18 48Q51 56 84 48" className="fill-none stroke-highlight" strokeWidth="2" />
      <path d="M46 8Q46 2 51 2T56 8Z" className={`fill-highlight ${out}`} strokeWidth="2" />
      <Face y={26} mouth="smile" />
    </Body>
  </>
);

export const mug = (
  <>
    <Shadow />
    <Feet />
    <path d="M38 20Q32 13 38 7T38-5" className={`fill-none stroke-muted ${css["crew-puff"]}`} strokeWidth="3.5" />
    <path d="M58 20Q52 13 58 7T58-5" className={`fill-none stroke-muted ${css["crew-puff-late"]}`} strokeWidth="3.5" />
    <Body>
      <path d="M76 40Q98 36 97 54T74 74" className={`fill-none ${out}`} strokeWidth="12" />
      <path d="M76 40Q98 36 97 54T74 74" className="fill-none stroke-accent" strokeWidth="6.5" />
      <path d="M22 28V72Q22 87 38 87H64Q80 87 80 72V28Z" className={`fill-accent ${out}`} />
      <path d="M26 34H33V74Q33 82 38 84 26 84 26 72Z" {...lit(0.28)} />
      <path d="M72 33H78V72Q78 85 64 85H46Q70 82 72 62Z" {...dim(0.25)} />
      <ellipse cx="51" cy="28" rx="29" ry="8" className={`fill-surface ${out}`} />
      <ellipse cx="51" cy="29" rx="23" ry="5" className="fill-muted" stroke="none" />
      <Face x={51} y={52} mouth="grin" />
      <g className={css["crew-wave"]} style={at(100, 100)}>
        <Arm d="M22 62Q4 58 8 42" sleeve="stroke-muted" />
        <circle cx="8" cy="39" r="6" className={`fill-surface ${out}`} strokeWidth="2" />
      </g>
    </Body>
  </>
);

export const clock = (
  <>
    <Shadow />
    <Both x={51}>
      <path d="M34 78L24 93" className={out} strokeWidth="8" />
      <path d="M34 78L24 93" className="stroke-highlight" strokeWidth="3.5" />
    </Both>
    <Body>
      <Wave />
      <path d="M51 18V8" className={out} strokeWidth="5" />
      <circle cx="51" cy="6" r="4.5" className={`fill-highlight ${out}`} strokeWidth="2" />
      <Both x={51}>
        <g className={css["crew-ring"]}>
          <path d="M17 26Q15 8 32 8 42 10 42 18Z" className={`fill-highlight ${out}`} />
          <path d="M20 22Q20 12 31 11" className="fill-none stroke-surface" strokeWidth="2.5" opacity=".8" />
        </g>
      </Both>
      <circle cx="51" cy="52" r="34" className={`fill-accent ${out}`} />
      <path d="M70 26A33 33 0 0 1 36 82 38 38 0 0 0 70 26Z" {...dim(0.25)} />
      <path d="M24 44Q29 28 44 23" className="fill-none stroke-surface" strokeWidth="3" opacity=".45" />
      <circle cx="51" cy="52" r="26" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M51 28.5V32M51 72V75.5M27.5 52H31M71 52H74.5" className={out} strokeWidth="2.5" />
      {/* The hands make a fine moustache */}
      <Face y={46} mouth="smile" />
      <g className={css["crew-tick"]}>
        <path d="M51 56Q42 52 36 58 45 62 51 57 57 62 66 58 60 52 51 56Z" className="fill-ink" stroke="none" />
      </g>
    </Body>
  </>
);

export const globe = (
  <>
    <Shadow />
    <path d="M30 94Q32 86 51 86T72 94Z" className={`fill-muted ${out}`} />
    <path d="M47 76H55V88H47Z" className={`fill-highlight ${out}`} strokeWidth="2" />
    <Body>
      <path d="M72 8A39 39 0 1 1 22 68" className={`fill-none ${out}`} strokeWidth="9" />
      <path d="M72 8A39 39 0 1 1 22 68" className="fill-none stroke-highlight" strokeWidth="4" />
      <circle cx="49" cy="42" r="31" className={`fill-accent ${out}`} />
      <g className={css["crew-drift"]}>
        <path d="M22 30Q30 14 44 14 46 20 38 22 40 28 30 30 28 36 21 38ZM64 16Q76 24 78 36 70 36 68 28 60 24 64 16ZM24 56Q34 54 38 62 36 68 32 68 26 62 24 56ZM60 62Q70 56 76 58 70 68 60 71Z" className="fill-line stroke-muted" strokeWidth="1.5" />
      </g>
      <path d="M66 17A31 31 0 0 1 40 71 40 40 0 0 0 66 17Z" {...dim(0.2)} />
      <path d="M25 34Q30 20 42 16" className="fill-none stroke-surface" strokeWidth="3" opacity=".5" />
      <Face x={49} y={38} mouth="hm" look={2.2} brows="worried" />
      <g className={css["crew-tap"]}>
        <Arm d="M20 62Q14 82 34 78 44 74 46 66" sleeve="stroke-muted" />
        <circle cx="46" cy="64" r="5.5" className={`fill-surface ${out}`} strokeWidth="2" />
      </g>
    </Body>
    <g className={css["crew-puff"]}>
      <text x="90" y="10" textAnchor="middle" fontSize="26" className="fill-highlight stroke-ink font-serif font-medium" strokeWidth="4" style={{ paintOrder: "stroke" }}>?</text>
    </g>
  </>
);

export const trophy = (
  <>
    <Shadow />
    <path d="M28 95V84H74V95Z" className={`fill-muted ${out}`} />
    <path d="M38 87H64V92H38Z" className={`fill-highlight ${out}`} strokeWidth="1.5" />
    <Body>
      <path d="M45 62H57L62 84H40Z" className={`fill-accent ${out}`} />
      <path d="M53 63H56L60 83H52Z" {...dim(0.25)} />
      <Both x={51}>
        <path d="M26 24Q4 18 8 36 12 52 34 52" className={`fill-none ${out}`} strokeWidth="10" />
        <path d="M26 24Q4 18 8 36 12 52 34 52" className="fill-none stroke-accent" strokeWidth="5" />
      </Both>
      <path d="M22 14H80Q82 62 51 66 20 62 22 14Z" className={`fill-accent ${out}`} />
      <path d="M27 20H36Q34 44 44 60 27 52 27 20Z" {...lit(0.4)} />
      <path d="M70 18H77Q78 58 51 63 72 48 70 18Z" {...dim(0.2)} />
      <ellipse cx="51" cy="14" rx="30" ry="6" className={`fill-highlight ${out}`} />
      <ellipse cx="51" cy="14.5" rx="23" ry="3" {...dim(0.35)} />
      <Face y={33} mouth="grin" />
    </Body>
    <Spark x={8} y={8} />
    <Spark x={96} y={4} late />
    <Spark x={92} y={70} />
  </>
);

export const paper = (
  <>
    <Shadow />
    <Feet />
    <Body>
      <path d="M30 22L44 12 60 16 74 14 82 32 90 46 82 62 80 78 62 86 46 84 28 86 20 68 12 54 20 40Z" className={`fill-surface ${out}`} />
      <path d="M74 14L82 32 90 46 82 62 80 78 62 86 46 84Q74 74 74 14Z" {...dim(0.12)} />
      <path d="M30 22L38 28 32 34M60 16L58 22M82 32L74 36M20 68L30 66 34 74M80 78L70 72 60 78M12 54L20 54" className="fill-none stroke-muted" strokeWidth="2" />
      <path d="M36 72H54M40 78H50" className="stroke-line" strokeWidth="2.5" />
      <Face y={44} mouth="sad" brows="worried" />
      <g transform="translate(34 56)">
        <path d="M0-6C6 1 5 7 0 7S-6 1 0-6Z" className={`fill-accent ${out} ${css["crew-tear"]}`} strokeWidth="2" />
      </g>
      <Both x={51}>
        <Arm d="M18 62Q6 70 10 82" sleeve="stroke-muted" />
        <circle cx="10" cy="83" r="5" className={`fill-surface ${out}`} strokeWidth="2" />
      </Both>
    </Body>
  </>
);

export const pencil = (
  <>
    <Shadow />
    <Feet />
    <Body>
      <Guard />
      <path d="M31 28L51-4 71 28Z" className={`fill-line ${out}`} />
      <path d="M44.5 7L51-4 57.5 7Q51 10 44.5 7Z" className={`fill-ink ${out}`} strokeWidth="2" />
      <path d="M31 28Q36 22 41 28 46 22 51 28 56 22 61 28 66 22 71 28V74H31Z" className={`fill-accent ${out}`} />
      <path d="M34 30Q37 27 40 30V73H34Z" {...lit(0.4)} />
      <path d="M62 30Q66 26 69 29V73H62Z" {...dim(0.22)} />
      <path d="M31 70H71V79H31Z" className={`fill-surface ${out}`} strokeWidth="2" />
      <path d="M37 71V78M44 71V78M51 71V78M58 71V78M65 71V78" className="stroke-muted" strokeWidth="1.5" />
      <path d="M31 79H71V84Q71 89 66 89H36Q31 89 31 84Z" className={`fill-highlight ${out}`} />
      <Face y={42} mouth="firm" brows="brave" />
    </Body>
  </>
);

export const eraser = (
  <>
    <Shadow />
    <Feet />
    <Body>
      <Guard />
      <path d="M28 22Q28 10 40 10H64Q76 10 76 22V60H28Z" className={`fill-highlight ${out}`} />
      <path d="M32 24Q32 14 41 14H48Q38 20 38 58H32Z" {...lit(0.4)} />
      <path d="M66 12Q74 14 74 24V58H64Q70 34 66 12Z" {...dim(0.15)} />
      <path d="M58 10L66 15 74 13" className="fill-none stroke-muted" strokeWidth="2" />
      <path d="M25 58H79V88H25Z" className={`fill-accent ${out}`} />
      <path d="M25 64H79M25 82H79" className="stroke-surface" strokeWidth="3" />
      <path d="M70 60H77V86H60Q70 76 70 60Z" {...dim(0.25)} />
      <Face y={33} mouth="firm" brows="brave" />
    </Body>
    <g className={`fill-highlight ${out} ${css["crew-puff"]}`} strokeWidth="1.5">
      <circle cx="8" cy="90" r="2.5" />
      <circle cx="96" cy="88" r="3" />
      <circle cx="90" cy="94" r="2" />
    </g>
  </>
);
