import type { Language } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { books, type BookData } from "./data";
import sizes from "./sizes.json";
import { searchable } from "./shared";

const wordsPerMinute = 230;

/** A book in one language, with everything a screen needs to show it. */
export type Book = Omit<
  BookData,
  "text" | "gutenberg" | "aliases" | "cover" | "art"
> & {
  title: string;
  author: string;
  /** The address of the author's page. For accounts, this is their id. */
  authorSlug: string;
  /** The language the book is written in. */
  textLanguage: Language;
  /** Without a picture, the app draws a cloth cover with the title on it. */
  cover: { src: string | null; width: number; height: number };
  blurb: string;
  /** The title as published, for the first page. */
  originalTitle: string;
  pages: number;
  minutes: number;
  /** Only for our out-of-copyright books. Null when an author published it. */
  classic: {
    cover: BookData["cover"];
    art: BookData["art"];
    sourceUrl: string;
  } | null;
  /**
   * Who added this private book. Only they and the friends they picked can see
   * it. Null for every other book.
   */
  addedBy: { id: string; name: string } | null;
  /** Titles, authors and genres in every language, ready for searching. */
  searchText: string;
};

/** "Charlotte Brontë" becomes "charlotte-bronte". */
const toSlug = (name: string) =>
  searchable(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const readingMinutes = (words: number) =>
  Math.max(1, Math.round(words / wordsPerMinute));

/** Counted from the real text by scripts/build_texts.py. */
const sizeOf = (slug: string) => sizes[slug as keyof typeof sizes];

/** The classics. `getAllBooks` in library.ts adds the authors' own books. */
export function getBooks(language: Language, messages: Messages): Book[] {
  return books.map(
    ({ text, gutenberg, aliases = [], cover, art, ...book }) => ({
      ...book,
      ...text[language],
      authorSlug: toSlug(text.en.author),
      textLanguage: "en",
      cover: {
        src: `/editions/${book.slug}.jpg`,
        width: cover.width,
        height: cover.height,
      },
      originalTitle: text.en.title,
      pages: sizeOf(book.slug).pages,
      minutes: readingMinutes(sizeOf(book.slug).words),
      classic: {
        cover,
        art,
        sourceUrl: `https://www.gutenberg.org/ebooks/${gutenberg}`,
      },
      addedBy: null,
      searchText: searchable(
        [
          ...Object.values(text).flatMap(({ title, author }) => [
            title,
            author,
          ]),
          ...aliases,
          ...book.genres.flatMap((genre) => [genre, messages.genres[genre]]),
        ].join(" "),
      ),
    }),
  );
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
