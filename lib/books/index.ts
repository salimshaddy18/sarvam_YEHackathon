import type { Language } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { books, type BookData } from "./data";
import sizes from "./sizes.json";
import { searchable } from "./shared";

const wordsPerMinute = 230;

/** A book in one language, with everything a screen needs to show it. */
export type Book = Omit<BookData, "text" | "gutenberg" | "aliases"> & {
  title: string;
  author: string;
  blurb: string;
  /** The title as published, for the first page. */
  originalTitle: string;
  pages: number;
  minutes: number;
  sourceUrl: string;
  /** Titles, authors and genres in every language, ready for searching. */
  searchText: string;
};

/** Counted from the real text by scripts/build_texts.py. */
const sizeOf = (slug: string) => sizes[slug as keyof typeof sizes];

export function getBooks(language: Language, messages: Messages): Book[] {
  return books.map(({ text, gutenberg, aliases = [], ...book }) => ({
    ...book,
    ...text[language],
    originalTitle: text.en.title,
    pages: sizeOf(book.slug).pages,
    minutes: Math.round(sizeOf(book.slug).words / wordsPerMinute),
    sourceUrl: `https://www.gutenberg.org/ebooks/${gutenberg}`,
    searchText: searchable(
      [
        ...Object.values(text).flatMap(({ title, author }) => [title, author]),
        ...aliases,
        ...book.genres.flatMap((genre) => [genre, messages.genres[genre]]),
      ].join(" "),
    ),
  }));
}

/** "2 hours" or "55 minutes", in the reader's language. */
export function formatMinutes(minutes: number, language: Language) {
  const hours = Math.round(minutes / 60);
  const [value, unit] = minutes < 60 ? [minutes, "minute"] : [hours, "hour"];
  // Intl only knows a clipped "ம." for hours in Tamil, so spell it out.
  if (language === "ta" && unit === "hour") {
    return `${new Intl.NumberFormat(`${language}-u-nu-latn`).format(hours)} மணி நேரம்`;
  }
  return new Intl.NumberFormat(`${language}-u-nu-latn`, {
    style: "unit",
    unit: unit as string,
    unitDisplay: "long",
  }).format(value as number);
}
