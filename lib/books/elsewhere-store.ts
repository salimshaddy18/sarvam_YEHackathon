import "server-only";
import { isWork, type OtherBook } from "./elsewhere";
import { searchable } from "./shared";

// Open Library is free and needs no key. It only gets the words of the search,
// from our server, and nothing about the reader.
const site = "https://openlibrary.org";
const oneDay = 60 * 60 * 24;

async function ask<T>(path: string, again = true): Promise<T | null> {
  try {
    const response = await fetch(`${site}${path}`, {
      headers: { "User-Agent": "book-search/1.0" },
      next: { revalidate: oneDay },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`answered ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("Open Library failed:", (error as Error).message);
    // It is often only busy for a moment.
    return again ? ask(path, false) : null;
  }
}

/** The languages people here read most, by their code in libraries. */
const codes: Record<string, string> = {
  eng: "en",
  hin: "hi",
  mar: "mr",
  tam: "ta",
  ben: "bn",
  tel: "te",
  guj: "gu",
  kan: "kn",
  mal: "ml",
  pan: "pa",
  urd: "ur",
  ori: "or",
  asm: "as",
  san: "sa",
};

const fields = [
  "key",
  "title",
  "author_name",
  "first_publish_year",
  "cover_i",
  "number_of_pages_median",
  "language",
  "ratings_average",
  "ratings_count",
  "ebook_access",
  "ia",
  // The edition that fits the search best. "O Alquimista" is "The Alchemist".
  "editions",
  "editions.title",
  "editions.cover_i",
].join(",");

type Found = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  number_of_pages_median?: number;
  language?: string[];
  ratings_average?: number;
  ratings_count?: number;
  ebook_access?: string;
  ia?: string[];
  editions?: { docs?: { title?: string; cover_i?: number }[] };
};

/** "Godan. (Hindi Edition)" is just "Godan". */
const cleanTitle = (title: string) =>
  title
    .replace(/\s+/g, " ")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .replace(/([^.])\.$/, "$1")
    .trim();

/** Books about a book, which would stand in front of the real one. */
const aside =
  /\b(summary|workbook|journal|study guide|notes on|classicnotes|sparknotes|planner|tracker|analysis of)\b/i;

/** Null when Open Library did not answer. */
export async function searchElsewhere(
  words: string,
): Promise<OtherBook[] | null> {
  const query = new URLSearchParams({
    q: words,
    fields,
    lang: "en",
    limit: "20",
  });
  const answer = await ask<{ docs?: Found[] }>(`/search.json?${query}`);
  if (!answer) return null;

  const seen = new Set<string>();
  const books = (answer.docs ?? []).flatMap((found): OtherBook[] => {
    const work = found.key.replace("/works/", "");
    const author = cleanTitle(found.author_name?.[0] ?? "");
    const edition = found.editions?.docs?.[0];
    const title =
      cleanTitle(edition?.title ?? "") || cleanTitle(found.title ?? "");
    // "Prem Chand" and "Premchand" are the same person.
    const name = searchable(title + author).replace(/[^\p{L}\p{N}]/gu, "");
    if (!isWork(work) || !author || !title || seen.has(name)) return [];
    seen.add(name);
    const picture = edition?.cover_i ?? found.cover_i;
    return [
      {
        work,
        title,
        author,
        cover:
          picture && picture > 0
            ? `https://covers.openlibrary.org/b/id/${picture}-M.jpg`
            : null,
        year: found.first_publish_year ?? null,
        pages: found.number_of_pages_median ?? null,
        languages: (found.language ?? []).flatMap((code) => codes[code] ?? []),
        // One or two votes say little.
        rating:
          (found.ratings_count ?? 0) >= 3
            ? (found.ratings_average ?? null)
            : null,
        free:
          found.ebook_access === "public" && found.ia?.[0]
            ? `https://archive.org/details/${encodeURIComponent(found.ia[0])}`
            : null,
      },
    ];
  });
  // Best matches first, but real books with a picture before all others.
  const rank = ({ title, cover }: OtherBook) =>
    (cover ? 0 : 1) + (aside.test(title) ? 2 : 0);
  return books.toSorted((a, b) => rank(a) - rank(b)).slice(0, 12);
}

/** One book by Open Library's name for it. */
export const findElsewhere = async (work: string) =>
  (await searchElsewhere(`key:/works/${work}`))?.find(
    (book) => book.work === work,
  ) ?? null;

/** What the book is about. Empty when nobody wrote it down. */
export async function aboutElsewhere(work: string): Promise<string | null> {
  const answer = await ask<{ description?: string | { value?: string } }>(
    `/works/${work}.json`,
  );
  if (!answer) return null;
  const { description } = answer;
  const text =
    (typeof description === "string" ? description : description?.value) ?? "";
  const plain = text
    // Below a line of dashes come sources and lists of editions.
    .split(/\n\s*-{3,}/)[0]
    .replace(/\(\[source\][^)]*\)?\)?/gi, "")
    .replace(/\[([^\]]+)\](\([^)]*\)|\[\d+\]|:)/g, "$1")
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/\r/g, "")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
  if (plain.length <= 900) return plain;
  // Ends after a whole sentence.
  const cut = plain.slice(0, 900);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("। "));
  return end > 300 ? cut.slice(0, end + 1) : `${cut.trimEnd()}…`;
}
