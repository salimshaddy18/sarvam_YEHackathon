import "server-only";
import { cache } from "react";
import { sentences } from "@/components/reading/speech";
import { getMessages } from "@/lib/i18n/server";
import type { Language } from "@/lib/i18n/languages";
import { getMe } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { getSampleReviews } from "./samples";
import { getBookText, type BookText } from "./text";
import { withTranslations, type Translation } from "./translations";

export type Review = {
  book: string;
  /** Who wrote it. Two people can share a name, so keep the id too. */
  by: { id: string; name: string };
  rating: number;
  text: string;
  at: string;
  /** Written by us for a made-up reader. Always say so on screen. */
  sample?: boolean;
  /** The language of the text, when we know it. */
  language?: Language;
  /** In the reader's language, once someone has needed it. */
  translation?: Translation;
};

/** A comment or a voice note on one line. */
export type LineNote = {
  id: string;
  book: string;
  by: { id: string; name: string };
  /** The line itself, and the page it is on. */
  quote: string;
  page: number;
  text: string;
  /** Only voice notes have a length. */
  seconds: number | null;
  at: string;
};

/** Null for the local test account too: the database does not know it. */
async function getDatabase() {
  return (await getMe())?.id ? getSupabase() : null;
}

type Person = { username: string; display_name: string } | null;
const person = "profiles(username, display_name)" as const;

/** What the line says. Pages count from 1. */
function findLine(text: BookText, paragraph: number, sentence: number) {
  const found = text.paragraphs[paragraph];
  if (typeof found !== "string") return null;
  // The reader numbers lines the same way, in ChapterPane.
  const lines = found.includes("\n") ? found.split("\n") : sentences(found);
  const quote = lines[sentence]?.trim();
  if (!quote) return null;
  return {
    quote,
    page: text.pages.findLastIndex((start) => start <= paragraph) + 1,
  };
}

async function namer() {
  const { auth } = await getMessages();
  return (profile: Person) =>
    profile?.display_name ||
    (profile?.username.startsWith("guest_") ? "" : profile?.username) ||
    auth.guestName;
}

/** Every review of these books, with commas between their slugs. */
export const readReviews = cache(async (slugs: string) => {
  const supabase = await getDatabase();
  const result = await supabase
    ?.from("reviews")
    .select(`user_id, book, rating, text, updated_at, ${person}`)
    .in("book", slugs.split(","))
    .order("updated_at", { ascending: false });
  return result?.data ?? null;
});

/**
 * What readers said about these books, the newest first. Null when it did not
 * load. Authors do not count as readers of their own books. Each comes with its
 * translation into `language`, if that is saved.
 */
export async function getReviews(
  books: { slug: string; authorSlug: string }[],
  language: Language,
): Promise<Review[] | null> {
  const samples = getSampleReviews(books.map((book) => book.slug));
  const supabase = await getDatabase();
  if (!supabase) return samples;
  const nameOf = await namer();
  const data = await readReviews(books.map(({ slug }) => slug).join());
  if (!data) return null;
  const writers = new Map(books.map((book) => [book.slug, book.authorSlug]));
  const real = data
    .filter((row) => writers.get(row.book) !== row.user_id)
    .map((row) => ({
      book: row.book,
      by: { id: row.user_id, name: nameOf(row.profiles) },
      rating: row.rating,
      text: row.text,
      at: row.updated_at,
    }));
  // Real people come first.
  return withTranslations([...real, ...samples], language);
}

/** What one reader said about books, the newest first. */
export async function getReviewsBy(
  id: string,
  language: Language,
): Promise<Review[]> {
  const supabase = await getDatabase();
  const nameOf = await namer();
  const { data } = (await supabase
    ?.from("reviews")
    .select(`book, rating, text, updated_at, ${person}`)
    .eq("user_id", id)
    .order("updated_at", { ascending: false })) ?? { data: null };
  return withTranslations(
    (data ?? []).map((row) => ({
      book: row.book,
      by: { id, name: nameOf(row.profiles) },
      rating: row.rating,
      text: row.text,
      at: row.updated_at,
    })),
    language,
  );
}

/** The newest comments and voice notes, each with the line it is about. */
export async function getLineNotes(
  slugs: string[],
  limit: number,
): Promise<LineNote[] | null> {
  const supabase = await getDatabase();
  if (!supabase || slugs.length === 0) return [];
  const nameOf = await namer();
  const [comments, voices] = await Promise.all([
    supabase
      .from("comments")
      .select(
        `id, user_id, book, paragraph, sentence, text, created_at, ${person}`,
      )
      .in("book", slugs)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("voice_notes")
      .select(
        `id, user_id, book, paragraph, sentence, seconds, transcript, created_at, ${person}`,
      )
      .in("book", slugs)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);
  if (comments.error || voices.error) return null;

  const rows = [
    ...comments.data.map((row) => ({ ...row, seconds: null })),
    ...voices.data.map(({ transcript, ...row }) => ({
      ...row,
      text: transcript,
    })),
  ]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);

  const notes = await Promise.all(
    rows.map(async (row) => {
      const text = await getBookText(row.book);
      const line = text && findLine(text, row.paragraph, row.sentence);
      if (!line) return [];
      return {
        ...line,
        id: row.id,
        book: row.book,
        by: { id: row.user_id, name: nameOf(row.profiles) },
        text: row.text,
        seconds: row.seconds,
        at: row.created_at,
      };
    }),
  );
  return notes.flat();
}

/** Readers and likes for each of my own books. */
export async function getMyCounts() {
  const supabase = await getSupabase();
  const { data } = (await supabase?.rpc("my_book_counts")) ?? { data: null };
  return new Map((data ?? []).map((row) => [row.book, row]));
}

/**
 * What an author wrote about themselves. Null for people who only read, so
 * their profile is not shown to strangers.
 */
export async function getAbout(id: string) {
  const supabase = await getSupabase();
  const { data } = (await supabase
    ?.from("profiles")
    .select("about, username, display_name, role, author_books(slug)")
    .eq("id", id)
    .eq("author_books.is_private", false)
    .limit(1, { referencedTable: "author_books" })
    .maybeSingle()) ?? { data: null };
  if (!data || (data.role !== "author" && data.author_books.length === 0))
    return null;
  return { about: data.about, name: data.display_name || data.username };
}
