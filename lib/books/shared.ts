// Small enough to send to the browser. The full book list stays on the server.

export const genres = [
  "classics",
  "mystery",
  "adventure",
  "scifi",
  "children",
  "india",
  "poetry",
] as const;
export type Genre = (typeof genres)[number];

/** Books that authors publish here. The database checks for the same prefix. */
export const isOwnBook = (slug: string) => slug.startsWith("own-");

/** The longest book we accept, in characters. */
export const longestText = 600_000;
/** Books people add for themselves can be longer. The database checks too. */
export const longestPrivateText = 2_000_000;

/** Makes "Brontë" match "bronte", and फ़ match फ. */
export const searchable = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u093c]/g, "")
    .toLowerCase();

/** Null when nobody has rated it yet. */
export const averageOf = (reviews: { rating: number }[]) =>
  reviews.length === 0
    ? null
    : reviews.reduce((sum, { rating }) => sum + rating, 0) / reviews.length;
