import "server-only";
import { cookies } from "next/headers";
import { getBookText } from "./books/text";
import {
  oneYear,
  parsePlaces,
  placesCookie,
  withPlace,
  type Place,
  type Places,
} from "./progress-cookie";
import type { User } from "./session";
import { getSupabase } from "./supabase/server";

/** Every book this person has opened, the most recent first. */
export async function getPlaces(user: User): Promise<Places> {
  if (!user.id)
    return parsePlaces(
      (await cookies()).get(placesCookie(user.username))?.value,
    );

  const supabase = await getSupabase();
  const { data } = (await supabase
    ?.from("reading_progress")
    .select("book, page, paragraph")
    .order("updated_at", { ascending: false })) ?? { data: null };
  return Object.fromEntries(
    (data ?? []).map(({ book, page, paragraph }) => [
      book,
      { page, paragraph },
    ]),
  );
}

/** The last page read in each book, by slug. */
export async function getProgress(user: User): Promise<Record<string, number>> {
  const places = await getPlaces(user);
  return Object.fromEntries(
    Object.entries(places).map(([slug, { page }]) => [slug, page]),
  );
}

/** Saves a place, if the book really has that page. Returns whether it did. */
export async function setPlace(user: User, slug: string, place: Place) {
  const text = await getBookText(slug);
  const inside = (value: unknown, from: number, to: number) =>
    Number.isInteger(value) && Number(value) >= from && Number(value) <= to;
  if (
    !text ||
    !inside(place?.page, 1, text.pages.length) ||
    !inside(place?.paragraph, 0, text.paragraphs.length - 1)
  )
    return false;

  if (!user.id) {
    const store = await cookies();
    const name = placesCookie(user.username);
    store.set(name, withPlace(store.get(name)?.value, slug, place), {
      maxAge: oneYear,
      sameSite: "lax",
    });
    return true;
  }

  const supabase = await getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from("reading_progress").upsert({
    user_id: user.id,
    book: slug,
    page: place.page,
    paragraph: place.paragraph,
    updated_at: new Date().toISOString(),
  });
  return !error;
}
