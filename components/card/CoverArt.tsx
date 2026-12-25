import type { Emblem, Frame } from "@/lib/card";

/*
 * Line art for the cover of a reader's own book. Each drawing uses a single
 * colour, like the stamped covers of old cloth-bound books.
 */

const pictures: Record<Emblem, string[]> = {
  lamp: [
    "M18 55C23 75 73 75 78 55C62 62 34 62 18 55Z",
    "M39 71L34 80H62L57 71",
    "M48 18C59 33 58 46 48 53C38 46 37 33 48 18Z",
    "M48 35C52 41 51 46 48 49C45 46 44 41 48 35Z",
    "M28 38L21 34M68 38L75 34M34 24L29 17M62 24L67 17",
  ],
  moon: [
    "M58 16A33 33 0 1 0 80 62A26 26 0 0 1 58 16Z",
    "M70 24L72.500 31.500L80 34L72.500 36.500L70 44L67.500 36.500L60 34L67.500 31.500Z",
    "M86 48V54M83 51H89M82 14V18M80 16H84",
  ],
  boat: [
    "M12 52L27 74H69L84 52L62 58H34Z",
    "M48 18L68 57M48 18L28 57M48 18V58",
    "M14 84Q22 77 31 84T48 84T65 84T82 84",
  ],
  lotus: [
    "M48 20C61 36 61 54 48 68C35 54 35 36 48 20Z",
    "M37 38C30 32 23 30 17 30C17 50 29 65 48 68",
    "M59 38C66 32 73 30 79 30C79 50 67 65 48 68",
    "M18 47C13 47 9 49 6 52C15 67 31 72 48 68",
    "M78 47C83 47 87 49 90 52C81 67 65 72 48 68",
    "M26 80H70M37 87H59",
  ],
  feather: [
    "M80 10C58 12 36 28 30 62L38 59L37 66C47 64 55 58 60 50L52 50C61 46 68 40 72 31L65 32C74 26 79 18 80 10Z",
    "M18 87C27 64 45 38 67 23",
    "M12 88H34",
  ],
  hills: [
    "M36 47A13 13 0 1 1 60 47",
    "M48 20V12M29 28L23 22M67 28L73 22M24 42H16M72 42H80",
    "M6 74C20 46 34 46 48 68C60 44 76 46 90 74",
    "M48 68C50 71 51 72 52 74M10 82H86M24 89H72",
  ],
  tree: [
    "M48 12C60 10 69 18 69 26C80 27 86 38 80 47C74 55 61 53 56 48H40C35 53 22 55 16 47C10 38 16 27 27 26C27 18 36 10 48 12Z",
    "M44 48C47 60 45 70 40 82M52 48C49 60 51 70 56 82",
    "M24 52V72M32 52V64M64 52V64M72 52V72",
    "M16 84H80",
  ],
  key: [
    "M48 12A16 16 0 1 1 47.900 12Z",
    "M48 21A7 7 0 1 1 47.900 21Z",
    "M45 44V86H51V44M41 48H55",
    "M51 66H64V72H51M51 78H60V84H51",
  ],
};

const borders: Record<Frame, string[]> = {
  lines: [
    "M8 8H292V372H8Z",
    "M16 16H284V364H16Z",
    "M16 34H34V16M266 16V34H284M284 346H266V364M34 364V346H16",
  ],
  arch: [
    "M8 8H292V372H8Z",
    "M22 358V150C22 128 34 116 50 112C50 88 68 72 92 72C96 48 120 42 150 18C180 42 204 48 208 72C232 72 250 88 250 112C266 116 278 128 278 150V358Z",
    "M30 350V152C30 134 42 123 58 119M270 350V152C270 134 258 123 242 119M30 350H270",
    "M24 24H58M24 24V58M276 24H242M276 24V58",
  ],
  corners: [
    "M58 10H242M58 370H242M10 58V322M290 58V322",
    "M10 58C10 44 22 44 26 34C30 24 22 18 16 22C10 26 14 34 22 32M58 10C44 10 44 22 34 26M26 34C32 40 40 36 40 28M34 26C40 32 36 40 28 40",
    "M290 58C290 44 278 44 274 34C270 24 278 18 284 22C290 26 286 34 278 32M242 10C256 10 256 22 266 26M274 34C268 40 260 36 260 28M266 26C260 32 264 40 272 40",
    "M10 322C10 336 22 336 26 346C30 356 22 362 16 358C10 354 14 346 22 348M58 370C44 370 44 358 34 354M26 346C32 340 40 344 40 352M34 354C40 348 36 340 28 340",
    "M290 322C290 336 278 336 274 346C270 356 278 362 284 358C290 354 286 346 278 348M242 370C256 370 256 358 266 354M274 346C268 340 260 344 260 352M266 354C260 348 264 340 272 340",
  ],
};

export const inkClass = {
  green: "text-accent",
  black: "text-ink",
  sepia: "text-muted",
};

export function EmblemArt({
  emblem,
  className = "",
}: {
  emblem: Emblem;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {pictures[emblem].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

export function FrameArt({
  frame,
  className = "",
}: {
  frame: Frame;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 380"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      className={className}
    >
      {borders[frame].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
