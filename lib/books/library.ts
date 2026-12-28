import "server-only";
import { cache } from "react";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { isLanguage } from "@/lib/i18n/languages";
import { supabaseEnv } from "@/lib/supabase/env";
import { getSupabase } from "@/lib/supabase/server";
import { getBooks, readingMinutes, type Book } from ".";
import { genres, searchable } from "./shared";

/**
 * The books people published here or added for themselves, newest first. The
 * database leaves out private ones that are not for this reader. Empty if they
 * cannot load.
 */
async function getOwnBooks(): Promise<Book[]> {
  const supabase = await getSupabase();
  const { data, error } = (await supabase
    ?.from("author_books")
    .select("*, profiles(username, display_name)")
    .order("created_at", { ascending: false })) ?? { data: null, error: null };
  if (error) console.error("People's books did not load:", error.message);
  if (!data) return [];
  const messages = await getMessages();

  return data.flatMap(({ profiles, ...row }) => {
    const genre = genres.find((known) => known === row.genre);
    if (!genre || !isLanguage(row.language)) return [];
    const person = profiles?.display_name || profiles?.username || "";
    const author = row.writer ?? row.credit ?? person;
    const drawn = !row.cover_width || !row.cover_height;
    return {
      slug: row.slug,
      title: row.title,
      originalTitle: row.title,
      author,
      // Empty when we could not find out who the writer is.
      authorSlug: row.is_private
        ? (row.writer_slug ?? "")
        : row.credit
          ? ""
          : row.author_id,
      textLanguage: row.language,
      blurb: row.blurb,
      opening: row.opening,
      year: row.is_private ? null : new Date(row.created_at).getFullYear(),
      genres: [genre],
      pages: row.pages,
      minutes: readingMinutes(row.words),
      cover: drawn
        ? { src: null, width: 600, height: 900 }
        : {
            src: `${supabaseEnv?.url}/storage/v1/object/public/book-covers/${row.author_id}/${row.slug}.jpg`,
            width: row.cover_width!,
            height: row.cover_height!,
          },
      classic: null,
      addedBy: row.is_private ? { id: row.author_id, name: person } : null,
      searchText: searchable(
        [row.title, author, genre, messages.genres[genre]].join(" "),
      ),
    } satisfies Book;
  });
}

/** What the admin took off the library's shelves. Links to it still work. */
export async function getHiddenBooks(): Promise<Set<string>> {
  const supabase = await getSupabase();
  const { data } = (await supabase?.from("hidden_books").select("book")) ?? {};
  return new Set(data?.map(({ book }) => book));
}

/** Every book in the app, in the reader's language. New ones stand in front. */
export const getAllBooks = cache(async (): Promise<Book[]> => [
  ...(await getOwnBooks()),
  ...getBooks(await getLanguage(), await getMessages()),
]);
