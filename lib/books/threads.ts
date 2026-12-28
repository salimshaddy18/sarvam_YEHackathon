/**
 * The colours each book weaves into a reader's bookmark: the cloth, then the
 * pattern on it. Most come from the real cover. Books that only have a pale
 * title page got a dyed thread that suits their story. Like book spines, they
 * look the same in every theme.
 */
const threads: Record<string, [cloth: string, pattern: string]> = {
  "alice-in-wonderland": ["#a4544b", "#f3dcb6"],
  "anne-of-green-gables": ["#8fb09c", "#8a3b22"],
  "around-the-world": ["#3f7a50", "#f0d596"],
  "christmas-carol": ["#8c3f2a", "#f0d596"],
  "dorian-gray": ["#c9a56c", "#46372a"],
  dracula: ["#d9ac24", "#8f1f1a"],
  emma: ["#c9808a", "#f8ecd8"],
  frankenstein: ["#5d6f58", "#dfe6b4"],
  gitanjali: ["#2d2c33", "#d9b45c"],
  "great-expectations": ["#7d6a8e", "#f3e4c4"],
  "home-and-the-world": ["#c4623d", "#fbe7c4"],
  "hound-of-the-baskervilles": ["#a81816", "#f3d9a0"],
  "hungry-stones": ["#d98a2b", "#5a2418"],
  "invisible-man": ["#88202a", "#e9d8bd"],
  "jane-eyre": ["#6f1a2d", "#e0b05e"],
  "jekyll-and-hyde": ["#3a4a45", "#c9d4a0"],
  "jungle-book": ["#56582f", "#d8c483"],
  "looking-glass": ["#869656", "#fbf0d0"],
  "moby-dick": ["#2f5a6b", "#e6e2cc"],
  "pride-and-prejudice": ["#27406b", "#d9b765"],
  ramayana: ["#d4722a", "#fdf0c8"],
  "secret-garden": ["#5c7347", "#f0c9b8"],
  shakuntala: ["#3c8573", "#f7dfa4"],
  "sherlock-holmes": ["#30688d", "#e8cf94"],
  "tale-of-two-cities": ["#7fa8a3", "#6b2430"],
  "the-prophet": ["#1f1d22", "#c9a24f"],
  "time-machine": ["#96764e", "#f7ecd0"],
  "treasure-island": ["#6e4f2f", "#f0c65a"],
  "twenty-thousand-leagues": ["#1f6e78", "#f2ddb0"],
  "war-of-the-worlds": ["#b3452c", "#262a33"],
  "wizard-of-oz": ["#2f8a5b", "#f6e08a"],
  "wuthering-heights": ["#75607a", "#ece0c6"],
};

/** For books that readers wrote or brought themselves. */
const dyes: [string, string][] = [
  ["#22406a", "#f0d596"],
  ["#573a6b", "#f3cfb4"],
  ["#184c53", "#f0d596"],
  ["#8f4026", "#f9e4b8"],
  ["#7a2d3f", "#f0d596"],
];

const sum = (slug: string) =>
  [...slug].reduce(
    (total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973,
    7,
  );

/** The same book always weaves the same colours. */
export const threadOf = (slug: string): [cloth: string, pattern: string] =>
  threads[slug] ?? dyes[sum(slug) % dyes.length];

/** Which of the woven patterns a book uses, from 0. */
export const patternOf = (slug: string, patterns: number) =>
  sum(slug) % patterns;
