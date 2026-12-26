import "server-only";
import { cache } from "react";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { isLanguage } from "@/lib/i18n/languages";
import { supabaseEnv } from "@/lib/supabase/env";
import { getSupabase } from "@/lib/supabase/server";
import { getBooks, readingMinutes, type Book } from ".";
import { genres, searchable } from "./shared";

/** The books authors published here, newest first. Empty if they cannot load. */
async function getOwnBooks(): Promise<Book[]> {
  const supabase = await getSupabase();
  const { data } = (await supabase
    ?.from("author_books")
    .select("*, profiles(username, display_name)")
    .order("created_at", { ascending: false })) ?? { data: null };
  if (!data) return [];
  const messages = await getMessages();

  return data.flatMap(({ profiles, ...row }) => {
    const genre = genres.find((known) => known === row.genre);
    if (!genre || !isLanguage(row.language)) return [];
    const author = profiles?.display_name || profiles?.username || "";
    const drawn = !row.cover_width || !row.cover_height;
    return {
      slug: row.slug,
      title: row.title,
      originalTitle: row.title,
      author,
      authorSlug: row.author_id,
      textLanguage: row.language,
      blurb: row.blurb,
      opening: row.opening,
      year: new Date(row.created_at).getFullYear(),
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
      searchText: searchable(
        [row.title, author, genre, messages.genres[genre]].join(" "),
      ),
    } satisfies Book;
  });
}

/** Every book in the app, in the reader's language. New ones stand in front. */
export const getAllBooks = cache(async (): Promise<Book[]> => [
  ...(await getOwnBooks()),
  ...getBooks(await getLanguage(), await getMessages()),
]);
