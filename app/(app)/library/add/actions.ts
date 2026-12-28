"use server";

import { revalidatePath } from "next/cache";
import { newSlug, openingOf } from "@/lib/books/own";
import { genres, longestPrivateText } from "@/lib/books/shared";
import { splitText } from "@/lib/books/split";
import { findWriter } from "@/lib/books/writers";
import { getLanguage } from "@/lib/i18n/server";
import { isLanguage } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import {
  recogniseBook,
  recogniseChapters,
  type Details,
} from "@/lib/import/recognise";
import { canPublish, getUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/** What went wrong: the name of a message under addBook.errors. */
export type AddError = keyof Messages["addBook"]["errors"];

async function getAccount() {
  const user = await getUser();
  if (!user || !canPublish(user)) return null;
  const supabase = await getSupabase();
  return supabase && { id: user.id, supabase };
}

const isText = (value: unknown, most: number): value is string =>
  typeof value === "string" && value.length <= most;

/** The title, author, shelf and language, as far as Sarvam can tell. */
export async function recognise(
  front: string,
  hints: string,
): Promise<Details | null> {
  const key = process.env.SARVAM_API_KEY;
  if (!key || !isText(front, 6000) || !isText(hints, 600)) return null;
  return (await getAccount()) && recogniseBook(front, hints, key);
}

export async function findChapters(lines: string[]): Promise<number[]> {
  const key = process.env.SARVAM_API_KEY;
  if (
    !key ||
    !Array.isArray(lines) ||
    lines.length > 500 ||
    !lines.every((line) => isText(line, 100))
  )
    return [];
  return (await getAccount()) ? recogniseChapters(lines, key) : [];
}

export type FoundWriter = {
  slug: string;
  name: string;
  years: string;
  about: string;
};

export async function lookUpWriter(
  name: string,
  title: string,
): Promise<FoundWriter | null> {
  if (!isText(name, 120) || !isText(title, 120) || !name.trim()) return null;
  if (!(await getAccount())) return null;
  const writer = await findWriter(name.trim(), title.trim());
  return (
    writer && {
      slug: writer.slug,
      name: writer.name,
      years: writer.born ? `${writer.born}–${writer.died ?? ""}` : "",
      about: writer.about[await getLanguage()] ?? "",
    }
  );
}

export async function addBook(book: {
  title: string;
  author: string;
  writer: string | null;
  blurb: string;
  genre: string;
  language: string;
  text: string;
  mine: boolean;
}): Promise<{ error: AddError } | { slug: string }> {
  const account = await getAccount();
  if (!account) return { error: "failed" };
  const { title, author, writer, blurb, text } = book;
  const genre = genres.find((known) => known === book.genre);
  if (!isText(title, 120) || !title.trim()) return { error: "title" };
  if (!isText(author, 120) || !author.trim()) return { error: "author" };
  if (book.mine !== true) return { error: "mine" };
  if (!isText(text, longestPrivateText)) return { error: "long" };
  if (
    !genre ||
    !isLanguage(book.language) ||
    !isText(blurb, 600) ||
    !(writer === null || (isText(writer, 80) && /^[a-z0-9-]+$/.test(writer)))
  )
    return { error: "failed" };

  const { pages, paragraphs, words } = splitText(text, title);
  if (pages.length === 0) return { error: "file" };
  const slug = newSlug();
  const opening = openingOf(paragraphs[0] as string);
  const { error } = await account.supabase.rpc("add_private_book", {
    slug,
    title,
    writer: author,
    writer_slug: writer,
    blurb: blurb.trim() || opening,
    genre,
    language: book.language,
    opening,
    pages: pages.length,
    words,
    body: text,
  });
  if (error) return { error: error.code === "54000" ? "many" : "failed" };
  revalidatePath("/", "layout");
  return { slug };
}

/** Lets one friend read it. */
export async function shareBook(slug: string, friend: string) {
  const account = await getAccount();
  if (!account || !isText(slug, 60) || !isText(friend, 60)) return "failed";
  const { data } = await account.supabase.rpc("share_book", {
    p_book: slug,
    p_friend: friend,
  });
  revalidatePath("/", "layout");
  return data === "shared" || data === "full" ? data : "failed";
}

/** The owner stops sharing with a friend, or the friend gives it back. */
export async function stopSharing(slug: string, friend?: string) {
  const account = await getAccount();
  if (!account || !isText(slug, 60)) return false;
  const { data, error } = await account.supabase
    .from("book_shares")
    .delete()
    .eq("slug", slug)
    .eq("user_id", friend ?? account.id)
    .select("slug");
  revalidatePath("/", "layout");
  return !error && data.length > 0;
}
