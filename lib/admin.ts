import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getSupabase } from "./supabase/server";
import type { Database } from "./supabase/types";

type Functions = Database["public"]["Functions"];
export type Overview = Functions["admin_overview"]["Returns"];
export type Person = Functions["admin_people"]["Returns"][number];
export type Words = Functions["admin_words"]["Returns"][number];

/** How many people, reviews and comments stand on one page. */
export const perPage = 25;

/**
 * Whether the admin is asking. It only decides what to show: the database asks
 * again before it answers or changes anything.
 */
export const isAdmin = cache(async () => {
  const supabase = await getSupabase();
  const { data } = (await supabase?.rpc("am_i_admin")) ?? { data: false };
  return data === true;
});

/** For everyone else, these pages do not exist. */
export async function requireAdmin() {
  if (!(await isAdmin())) notFound();
}

const orNull = <T>(answer: { data: T; error: { message: string } | null }) => {
  if (!answer.error) return answer.data;
  console.error("The admin desk did not load:", answer.error.message);
  return null;
};

export async function getOverview() {
  const supabase = await getSupabase();
  return supabase && orNull(await supabase.rpc("admin_overview"));
}

export async function getPeople(search: string, page: number) {
  const supabase = await getSupabase();
  return (
    supabase &&
    orNull(
      await supabase.rpc("admin_people", {
        p_search: search,
        p_offset: page * perPage,
      }),
    )
  );
}

export async function getWords(page: number) {
  const supabase = await getSupabase();
  return (
    supabase &&
    orNull(await supabase.rpc("admin_words", { p_offset: page * perPage }))
  );
}

/** The numbers of each book, and what the admin wrote on its cover. */
export async function getBookDesk() {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const [counts, credits] = await Promise.all([
    supabase.rpc("admin_book_counts"),
    supabase
      .from("author_books")
      .select("slug, credit, profiles(username)")
      .eq("is_private", false),
  ]);
  const [numbers, published] = [orNull(counts), orNull(credits)];
  return (
    numbers &&
    published && {
      counts: new Map(numbers.map((row) => [row.book, row])),
      published: new Map(
        published.map(({ slug, credit, profiles }) => [
          slug,
          { credit: credit ?? "", by: profiles?.username ?? "" },
        ]),
      ),
    }
  );
}
