"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { genres } from "@/lib/books/shared";
import { getSupabase } from "@/lib/supabase/server";

// Every action says whether it worked. The database checks again who is asking.

async function asAdmin() {
  return (await isAdmin()) ? getSupabase() : null;
}

function done(error: { message: string } | null) {
  if (error) {
    console.error("The admin's change was not made:", error.message);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

export async function blockPerson(person: string, blocked: boolean) {
  const supabase = await asAdmin();
  if (!supabase) return false;
  const { error } = await supabase.rpc("admin_block", {
    p_user: person,
    p_blocked: blocked,
  });
  return done(error);
}

export async function deletePerson(person: string) {
  const supabase = await asAdmin();
  if (!supabase) return false;
  const { error } = await supabase.rpc("admin_delete_person", {
    p_user: person,
  });
  return done(error);
}

export async function hideBook(book: string, hidden: boolean) {
  const supabase = await asAdmin();
  if (!supabase) return false;
  const { error } = await supabase.rpc("admin_hide_book", {
    p_book: book,
    p_hidden: hidden,
  });
  return done(error);
}

export async function editBook(slug: string, form: FormData) {
  const read = (name: string, most: number) =>
    String(form.get(name) ?? "")
      .trim()
      .slice(0, most);
  const genre = genres.find((known) => known === form.get("genre"));
  const [title, blurb] = [read("title", 120), read("blurb", 600)];
  const supabase = await asAdmin();
  if (!supabase || !genre || !title || !blurb) return false;
  const { error } = await supabase.rpc("admin_edit_book", {
    p_slug: slug,
    p_title: title,
    p_credit: read("credit", 120),
    p_blurb: blurb,
    p_genre: genre,
  });
  return done(error);
}

export async function deleteBook(slug: string) {
  const supabase = await asAdmin();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("admin_delete_book", {
    p_slug: slug,
  });
  if (data)
    await supabase.storage.from("book-covers").remove([`${data}/${slug}.jpg`]);
  return done(error);
}

export async function removeWords(kind: string, id: string, writer: string) {
  const supabase = await asAdmin();
  if (!supabase) return false;
  // The recording goes first. Without its note, nobody can find it any more.
  if (kind === "voice") {
    const { error } = await supabase.storage
      .from("voice-notes")
      .remove([`${writer}/${id}`]);
    if (error) return done(error);
  }
  const { error } = await supabase.rpc("admin_delete_words", {
    p_kind: kind,
    p_id: id,
  });
  return done(error);
}
