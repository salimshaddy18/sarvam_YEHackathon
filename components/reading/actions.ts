"use server";

import { cookies } from "next/headers";
import { getBookText } from "@/lib/books/text";
import {
  oneYear,
  placesCookie,
  withPlace,
  type Place,
} from "@/lib/progress-cookie";
import { getUser } from "@/lib/session";

/**
 * Saves the place when the reader closes. The reader already keeps the cookie
 * itself; doing it here too makes every other screen show the new progress.
 */
export async function savePlace(slug: string, place: Place) {
  const user = await getUser();
  const text = await getBookText(slug);
  const inside = (value: number, from: number, to: number) =>
    Number.isInteger(value) && value >= from && value <= to;
  if (
    !user ||
    !text ||
    !inside(place.page, 1, text.pages.length) ||
    !inside(place.paragraph, 0, text.paragraphs.length - 1)
  )
    return;

  const store = await cookies();
  const name = placesCookie(user.username);
  store.set(name, withPlace(store.get(name)?.value, slug, place), {
    maxAge: oneYear,
    sameSite: "lax",
  });
}
