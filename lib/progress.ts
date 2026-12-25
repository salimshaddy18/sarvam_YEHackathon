import { cookies } from "next/headers";
import { parsePlaces, placesCookie, type Places } from "./progress-cookie";
import type { User } from "./session";

/** Every book this person has opened, the most recent first. */
export async function getPlaces(user: User): Promise<Places> {
  const cookie = (await cookies()).get(placesCookie(user.username));
  return parsePlaces(cookie?.value);
}

/** The last page read in each book, by slug. */
export async function getProgress(user: User): Promise<Record<string, number>> {
  const places = await getPlaces(user);
  return Object.fromEntries(
    Object.entries(places).map(([slug, { page }]) => [slug, page]),
  );
}
