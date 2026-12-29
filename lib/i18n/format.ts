import type { Language } from "./languages";

// Numbers, times and dates in the reader's language. Browsers know these words
// for every language here except Punjabi: Chrome says "7 days" where the server
// says "7 ਦਿਨ". So the Punjabi ones are written out below.

type Unit = "minute" | "hour" | "day";

const punjabi = {
  units: {
    minute: "ਮਿੰਟ",
    hour: ["ਘੰਟਾ", "ਘੰਟੇ"],
    day: "ਦਿਨ",
  },
  months: [
    "ਜਨਵਰੀ",
    "ਫ਼ਰਵਰੀ",
    "ਮਾਰਚ",
    "ਅਪ੍ਰੈਲ",
    "ਮਈ",
    "ਜੂਨ",
    "ਜੁਲਾਈ",
    "ਅਗਸਤ",
    "ਸਤੰਬਰ",
    "ਅਕਤੂਬਰ",
    "ਨਵੰਬਰ",
    "ਦਸੰਬਰ",
  ],
  weekdays: {
    Mon: ["ਸੋਮ", "ਸੋਮਵਾਰ"],
    Tue: ["ਮੰਗਲ", "ਮੰਗਲਵਾਰ"],
    Wed: ["ਬੁੱਧ", "ਬੁੱਧਵਾਰ"],
    Thu: ["ਵੀਰ", "ਵੀਰਵਾਰ"],
    Fri: ["ਸ਼ੁੱਕਰ", "ਸ਼ੁੱਕਰਵਾਰ"],
    Sat: ["ਸ਼ਨੀ", "ਸ਼ਨੀਵਾਰ"],
    Sun: ["ਐਤ", "ਐਤਵਾਰ"],
  } as Record<string, [string, string]>,
  languages: {
    en: "ਅੰਗਰੇਜ਼ੀ",
    hi: "ਹਿੰਦੀ",
    mr: "ਮਰਾਠੀ",
    ta: "ਤਮਿਲ",
    bn: "ਬੰਗਾਲੀ",
    te: "ਤੇਲਗੂ",
    gu: "ਗੁਜਰਾਤੀ",
    kn: "ਕੰਨੜ",
    ml: "ਮਲਿਆਲਮ",
    pa: "ਪੰਜਾਬੀ",
    ur: "ਉਰਦੂ",
    sa: "ਸੰਸਕ੍ਰਿਤ",
    ne: "ਨੇਪਾਲੀ",
    or: "ਉੜੀਆ",
    as: "ਅਸਾਮੀ",
    fr: "ਫ਼ਰਾਂਸੀਸੀ",
    de: "ਜਰਮਨ",
    es: "ਸਪੇਨੀ",
    it: "ਇਤਾਲਵੀ",
    pt: "ਪੁਰਤਗਾਲੀ",
    ru: "ਰੂਸੀ",
    zh: "ਚੀਨੀ",
    ja: "ਜਪਾਨੀ",
    ko: "ਕੋਰੀਆਈ",
    ar: "ਅਰਬੀ",
    fa: "ਫ਼ਾਰਸੀ",
    tr: "ਤੁਰਕੀ",
    nl: "ਡੱਚ",
    pl: "ਪੋਲਿਸ਼",
    la: "ਲਾਤੀਨੀ",
    el: "ਯੂਨਾਨੀ",
  } as Record<string, string>,
};

/** The language as Intl wants it, with the digits 0 to 9. */
export const localeOf = (language: string) =>
  language === "pa" ? "en-IN-u-nu-latn" : `${language}-u-nu-latn`;

/** "20 minutes", "2 hours" or "9 days". */
export function formatUnit(value: number, unit: Unit, language: string) {
  const number = new Intl.NumberFormat(localeOf(language)).format(value);
  if (language === "pa") {
    const word = punjabi.units[unit];
    return `${number} ${typeof word === "string" ? word : word[value === 1 ? 0 : 1]}`;
  }
  // Browsers shorten the Tamil word for hour to a single letter.
  if (language === "ta" && unit === "hour") return `${number} மணிநேரம்`;
  return new Intl.NumberFormat(localeOf(language), {
    style: "unit",
    unit,
    unitDisplay: "long",
  }).format(value);
}

/** A date, with only the parts asked for in `options`. */
export function formatDate(
  date: Date | number,
  language: Language,
  options: Pick<
    Intl.DateTimeFormatOptions,
    "weekday" | "day" | "month" | "year" | "timeZone"
  >,
) {
  if (language !== "pa") {
    return new Intl.DateTimeFormat(localeOf(language), options).format(date);
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      day: "numeric",
      month: "numeric",
      year: "numeric",
      timeZone: options.timeZone,
    })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  const weekday =
    options.weekday &&
    punjabi.weekdays[parts.weekday][options.weekday === "long" ? 1 : 0];
  const rest = [
    options.day && parts.day,
    options.month && punjabi.months[Number(parts.month) - 1],
    options.year && parts.year,
  ]
    .filter(Boolean)
    .join(" ");
  return [weekday, rest].filter(Boolean).join(", ");
}

/** "today" or "yesterday". */
export const formatDaysAgo = (days: number, language: Language) =>
  language === "pa" && days < 2
    ? ["ਅੱਜ", "ਕੱਲ੍ਹ"][Math.max(0, days)]
    : new Intl.RelativeTimeFormat(localeOf(language), {
        numeric: "auto",
      }).format(-days, "day");

/** What a language is called: "English", "अंग्रेज़ी". */
export const languageName = (code: string, language: Language) =>
  (language === "pa" && punjabi.languages[code]) ||
  (new Intl.DisplayNames([language === "pa" ? "en" : language], {
    type: "language",
  }).of(code) ??
    code);

/** How much of a book is read, from 0 to 1. Whoever has begun has read 1%. */
export const formatPart = (part: number, language: Language) =>
  new Intl.NumberFormat(localeOf(language), { style: "percent" }).format(
    Math.min(0.99, Math.max(0.01, part)),
  );
