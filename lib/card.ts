import { genres, type Genre } from "./books/shared";
import { fill } from "./i18n/languages";
import type { Messages } from "./i18n/messages/en";

// The reader's card: what someone tells us about themselves. Safe to use in
// the browser. lib/card-store.ts reads and saves it.

export const moments = ["morning", "travel", "quiet", "night"] as const;
export const paces = [10, 20, 30, 60] as const;
export const emblems = [
  "lamp",
  "moon",
  "boat",
  "lotus",
  "feather",
  "hills",
  "tree",
  "key",
] as const;
/** Earned by reading many days in a row. lib/streak.ts says how many. */
export const rewardEmblems = [
  "candle",
  "sun",
  "butterfly",
  "comet",
  "crown",
] as const;
/** This or that. People pick at most one from each pair. */
export const quirkPairs = [
  ["happy", "haunting"],
  ["bookmark", "corner"],
  ["one", "many"],
  ["patient", "peek"],
] as const;
/** First lines that do not give their book away. */
export const blindLines = [
  "christmas-carol",
  "hungry-stones",
  "war-of-the-worlds",
  "moby-dick",
  "pride-and-prejudice",
  "gitanjali",
  "secret-garden",
  "dracula",
  "jungle-book",
  "home-and-the-world",
  "twenty-thousand-leagues",
  "the-prophet",
  "dorian-gray",
  "jane-eyre",
  "frankenstein",
];
export const frames = ["lines", "arch", "corners"] as const;
/** How the book is bound. The first one is for people who have not chosen. */
export const inks = [
  "navy",
  "green",
  "teal",
  "plum",
  "wine",
  "rust",
  "mustard",
  "cream",
  "sepia",
  "black",
] as const;

export const mostGenres = 3;
export const nameLength = 30;
export const lineLength = 80;

export type RewardEmblem = (typeof rewardEmblems)[number];
export type Emblem = (typeof emblems)[number] | RewardEmblem;
export type Quirk = (typeof quirkPairs)[number][number];
export type Frame = (typeof frames)[number];
export type Ink = (typeof inks)[number];

export type Card = {
  /** Empty until they choose one. Then the username stands in. */
  name: string;
  /** Favourites, the dearest first. */
  genres: Genre[];
  /** The book whose first line they picked without knowing its name. */
  openingBook: string;
  quirks: Quirk[];
  belovedBook: string;
  motto: string;
  emblem: Emblem;
  frame: Frame;
  ink: Ink;
  /** Private: only the reader sees these two. */
  moment: (typeof moments)[number] | null;
  minutes: number | null;
  /** False until they have answered the questions once. */
  made: boolean;
};

const one = <T>(known: readonly T[], value: unknown) =>
  known.find((option) => option === value);
const line = (value: unknown, length: number) =>
  typeof value === "string"
    ? [...value.replace(/\s+/g, " ").trim()].slice(0, length).join("")
    : "";

/** Turns anything into a proper card, dropping whatever does not belong. */
export function toCard(value: unknown): Card {
  const from = (value ?? {}) as Record<string, unknown>;
  const quirks = Array.isArray(from.quirks) ? from.quirks : [];
  const chosen = Array.isArray(from.genres) ? from.genres : [];
  return {
    name: line(from.name, nameLength),
    genres: [...new Set(chosen)]
      .flatMap((name) => one(genres, name) ?? [])
      .slice(0, mostGenres),
    openingBook: blindLines.find((slug) => slug === from.openingBook) ?? "",
    quirks: quirkPairs.flatMap(
      (pair) => pair.find((quirk) => quirks.includes(quirk)) ?? [],
    ),
    belovedBook: line(from.belovedBook, lineLength),
    motto: line(from.motto, lineLength),
    emblem: one([...emblems, ...rewardEmblems], from.emblem) ?? "lamp",
    frame: one(frames, from.frame) ?? "lines",
    ink: one(inks, from.ink) ?? inks[0],
    moment: one(moments, from.moment) ?? null,
    minutes: one(paces, from.minutes) ?? null,
    made: from.made === true,
  };
}

/** Favourite genres first, then the rest in their usual order. */
export const favouritesFirst = (favourites: Genre[]) => [
  ...favourites,
  ...genres.filter((genre) => !favourites.includes(genre)),
];

/** Books from the favourite shelves, the dearest shelf and shortest book first. */
export function pickBooks<
  T extends { slug: string; genres: Genre[]; minutes: number },
>(books: T[], favourites: Genre[]): T[] {
  const rank = (book: T) =>
    favourites.findIndex((genre) => book.genres.includes(genre));
  return books
    .filter((book) => rank(book) >= 0)
    .sort((a, b) => rank(a) - rank(b) || a.minutes - b.minutes);
}

/** "20 minutes" or "9 days", in the reader's language. */
export const formatUnit = (
  value: number,
  unit: "minute" | "day",
  language: string,
) =>
  new Intl.NumberFormat(`${language}-u-nu-latn`, {
    style: "unit",
    unit,
    unitDisplay: "long",
  }).format(value);

/** The title of the reader's own book, made from their answers. */
export function titleOf(
  { genres: [first], moment }: Pick<Card, "genres" | "moment">,
  t: Messages["card"],
) {
  if (!first && !moment) return t.untitled;
  const subject = t.subjects[first ?? "any"];
  return moment ? fill(t.titles[moment], { subject }) : subject;
}

/** Some openings stop mid-sentence. This shows that there is more to come. */
export const firstLine = (opening: string) =>
  /[.!?]$/.test(opening) ? opening : `${opening}…`;
