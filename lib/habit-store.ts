import "server-only";
import { cache } from "react";
import { leastSeconds, type ReadingDay } from "./habit";
import type { Me } from "./session";
import { getSupabase } from "./supabase/server";

/**
 * The days they read, the latest first. Null when there is nothing to show:
 * the local test account has no row in the database, or it cannot be reached.
 */
export const getReadingDays = (user: Me) => readDays(user.id);

const readDays = cache(
  async (id: string | null): Promise<ReadingDay[] | null> => {
    if (!id) return null;
    const supabase = await getSupabase();
    const { data } = (await supabase
      ?.from("reading_days")
      .select("day, book, seconds")
      .order("day", { ascending: false })
      .order("seconds", { ascending: false })
      // A year of two or three books a day.
      .limit(1000)) ?? { data: null };
    if (!data) return null;

    const days = new Map<string, { seconds: number[]; books: string[] }>();
    for (const { day, book, seconds } of data) {
      const known = days.get(day) ?? { seconds: [], books: [] };
      known.seconds.push(seconds);
      known.books.push(book);
      days.set(day, known);
    }
    return [...days].flatMap(([day, { seconds, books }]) => {
      const total = seconds.reduce((sum, each) => sum + each, 0);
      return total < leastSeconds
        ? []
        : [{ day, minutes: Math.floor(total / 60), books, seconds }];
    });
  },
);

/** Adds to today. Returns whether it was saved. */
export async function addReadingTime(user: Me, book: string, seconds: number) {
  const supabase = user.id ? await getSupabase() : null;
  if (!supabase) return false;
  const { error } = await supabase.rpc("add_reading_time", {
    p_book: book,
    p_seconds: seconds,
  });
  return !error;
}
