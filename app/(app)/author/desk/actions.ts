"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { sentences } from "@/components/reading/speech";
import { genres, longestText } from "@/lib/books/shared";
import { splitText } from "@/lib/books/split";
import { isLanguage } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { canPublish, getUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/** What went wrong: the name of a message under author.errors. */
export type PublishError = keyof Messages["author"]["errors"];

const covers = "book-covers";
const largestCover = 1024 * 1024;

const newSlug = () =>
  `own-${Array.from({ length: 12 }, () => String.fromCharCode(97 + randomInt(26))).join("")}`;

/** The first words, for the page behind the cover. */
function openingOf(paragraph: string) {
  let opening = "";
  for (const sentence of sentences(paragraph)) {
    if (opening && opening.length + sentence.length > 220) break;
    opening += sentence;
  }
  opening = opening.trim();
  return opening.length > 300 ? `${opening.slice(0, 299).trimEnd()}…` : opening;
}

async function getAuthorAccount() {
  const user = await getUser();
  if (!user || !canPublish(user)) return null;
  const supabase = await getSupabase();
  return supabase && { id: user.id, supabase };
}

export async function publishBook(
  form: FormData,
): Promise<{ error: PublishError } | { slug: string }> {
  const account = await getAuthorAccount();
  if (!account) return { error: "failed" };
  const { id, supabase } = account;

  const read = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const title = read("title").slice(0, 120);
  const blurb = read("blurb").slice(0, 600);
  const body = read("text");
  const genre = genres.find((known) => known === read("genre"));
  const language = read("language");
  if (!title) return { error: "title" };
  if (!blurb) return { error: "blurb" };
  if (!body) return { error: "text" };
  if (body.length > longestText) return { error: "long" };
  if (!form.has("rights")) return { error: "rights" };
  if (!genre || !isLanguage(language)) return { error: "failed" };

  const { pages, paragraphs, words } = splitText(body, title);
  if (pages.length === 0) return { error: "text" };

  const slug = newSlug();
  const path = `${id}/${slug}.jpg`;
  const cover = form.get("cover");
  const size = [Number(read("coverWidth")), Number(read("coverHeight"))];
  const pictured = cover instanceof File && cover.size > 0;
  if (pictured) {
    if (
      cover.type !== "image/jpeg" ||
      cover.size > largestCover ||
      !size.every((side) => Number.isInteger(side) && side > 0 && side <= 2000)
    )
      return { error: "picture" };
    const { error } = await supabase.storage.from(covers).upload(path, cover, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });
    if (error) return { error: "failed" };
  }

  const { error } = await supabase.rpc("publish_book", {
    slug,
    title,
    blurb,
    genre,
    language,
    opening: openingOf(paragraphs[0] as string),
    pages: pages.length,
    words,
    body,
    ...(pictured && { cover_width: size[0], cover_height: size[1] }),
  });
  if (error) {
    if (pictured) await supabase.storage.from(covers).remove([path]);
    return { error: error.code === "54000" ? "many" : "failed" };
  }
  revalidatePath("/", "layout");
  return { slug };
}

/** Removes the book and everything written about it. */
export async function takeDownBook(slug: string) {
  const account = await getAuthorAccount();
  if (!account) return false;
  const { id, supabase } = account;
  const { data, error } = await supabase
    .from("author_books")
    .delete()
    .eq("slug", slug)
    .eq("author_id", id)
    .select("slug");
  if (error || data.length === 0) return false;
  await supabase.storage.from(covers).remove([`${id}/${slug}.jpg`]);
  revalidatePath("/", "layout");
  return true;
}

export async function saveAbout(about: string) {
  const account = await getAuthorAccount();
  if (!account || typeof about !== "string") return false;
  const { data, error } = await account.supabase
    .from("profiles")
    .update({ about: about.trim().slice(0, 600) })
    .eq("id", account.id)
    .select("id");
  if (error || data.length === 0) return false;
  revalidatePath("/", "layout");
  return true;
}
