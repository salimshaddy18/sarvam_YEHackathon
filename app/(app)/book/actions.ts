"use server";

import { revalidatePath } from "next/cache";
import { getAllBooks } from "@/lib/books/library";
import { getUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

async function getMember() {
  const user = await getUser();
  const supabase = user?.id ? await getSupabase() : null;
  return user?.id && supabase ? { id: user.id, supabase } : null;
}

/** Sends a book everyone can open to one friend. Says whether it worked. */
export async function sendBook(slug: string, friend: string) {
  const member = await getMember();
  if (!member || typeof slug !== "string" || typeof friend !== "string")
    return false;
  const book = (await getAllBooks()).find((known) => known.slug === slug);
  if (!book || book.addedBy) return false;
  const { data } = await member.supabase.rpc("send_book", {
    p_book: slug,
    p_friend: friend,
  });
  return data === true;
}

/** Puts away a book that a friend sent you. */
export async function putAway(slug: string, sender: string) {
  const member = await getMember();
  if (!member || typeof slug !== "string" || typeof sender !== "string")
    return false;
  const { error } = await member.supabase
    .from("book_tips")
    .delete()
    .match({ book: slug, sender, receiver: member.id });
  revalidatePath("/profile");
  return !error;
}
