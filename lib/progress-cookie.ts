/*
 * Where someone is in each book, kept in a cookie on their device.
 * TODO: move this to the reading_progress table once Supabase is connected.
 */
export type Place = {
  page: number;
  /** The number of the first paragraph on screen. */
  paragraph: number;
};
export type Places = Record<string, Place>;

export const placesCookie = (username: string) =>
  `places-${encodeURIComponent(username)}`;
export const oneYear = 60 * 60 * 24 * 365;

/** The most recently read book comes first. */
export function parsePlaces(value = ""): Places {
  const places: Places = {};
  for (const entry of value.split("|")) {
    const [slug, page, paragraph] = entry.split(":");
    if (
      !/^[a-z-]+$/.test(slug) ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(paragraph)
    )
      continue;
    places[slug] = { page: Number(page), paragraph: Number(paragraph) };
  }
  return places;
}

/** Adds one place, moves that book to the front, and returns the new value. */
export function withPlace(
  value: string | undefined,
  slug: string,
  place: Place,
) {
  const others = Object.entries(parsePlaces(value)).filter(
    ([other]) => other !== slug,
  );
  return [[slug, place] as const, ...others]
    .map(([name, { page, paragraph }]) => `${name}:${page}:${paragraph}`)
    .join("|");
}
