import type { Language } from "./i18n/languages";

// The reading habit: which days someone read, and for how long. Safe to use in
// the browser. lib/habit-store.ts reads and saves it.

/** One day of reading. The book they read the longest comes first. */
export type ReadingDay = {
  day: string;
  minutes: number;
  books: string[];
  /** The seconds with each of the books, in the same order. */
  seconds: number[];
};

/** Less than this is opening a book, not reading it. */
export const leastSeconds = 60;

const oneDay = 86_400_000;
const parse = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** Days are written like 2026-12-27. */
export const addDays = (day: string, count: number) =>
  new Date(parse(day) + count * oneDay).toISOString().slice(0, 10);

/** Today in India, where every date in the app is counted. */
export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format();

/**
 * Days read in a row, up to and with `last`. One day off in any seven does not
 * break it, and a day that is not over yet never does.
 */
export function runUntil(last: string, read: Set<string>) {
  let count = read.has(last) ? 1 : 0;
  let dayOff: string | null = null;
  for (let day = addDays(last, -1); ; day = addDays(day, -1)) {
    if (read.has(day)) {
      count += 1;
    } else {
      if (dayOff && parse(dayOff) - parse(day) < 7 * oneDay) return count;
      dayOff = day;
    }
  }
}

export const longestRun = (days: ReadingDay[]) => {
  const read = new Set(days.map(({ day }) => day));
  return Math.max(0, ...days.map(({ day }) => runUntil(day, read)));
};

export const formatDay = (
  day: string,
  language: Language,
  options: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat(`${language}-u-nu-latn`, {
    ...options,
    timeZone: "UTC",
  }).format(parse(day));

/** A short name for the day. Tamil's usual ones are too wide for a phone. */
export const formatWeekday = (day: string, language: Language) =>
  formatDay(day, language, { weekday: language === "ta" ? "narrow" : "short" });

/** "1 hour 20 minutes", in the reader's language. */
export function formatTime(minutes: number, language: Language) {
  const unit = (value: number, name: "hour" | "minute") =>
    new Intl.NumberFormat(`${language}-u-nu-latn`, {
      style: "unit",
      unit: name,
      unitDisplay: "long",
    }).format(value);
  const hours = Math.floor(minutes / 60);
  return [
    // Browsers shorten the Tamil word for hour to a single letter.
    hours > 0 && (language === "ta" ? `${hours} மணிநேரம்` : unit(hours, "hour")),
    (minutes % 60 > 0 || hours === 0) && unit(minutes % 60, "minute"),
  ]
    .filter(Boolean)
    .join(" ");
}
