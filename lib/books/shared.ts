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

/** How many letters must change to turn one word into the other. */
function slips(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}

/**
 * Whether every typed word is nearly in the text: "austin" finds Austen. Short
 * words must be right, and long ones may have two slips.
 */
export function soundsLike(text: string, words: string[]) {
  const known = text.split(/[^\p{L}\p{M}\p{N}]+/u);
  return words.every((word) => {
    if (text.includes(word)) return true;
    const most = word.length < 4 ? 0 : word.length < 7 ? 1 : 2;
    return known.some(
      (other) =>
        Math.abs(other.length - word.length) <= most &&
        slips(word, other) <= most,
    );
  });
}

/** Null when nobody has rated it yet. */
export const averageOf = (reviews: { rating: number }[]) =>
  reviews.length === 0
    ? null
    : reviews.reduce((sum, { rating }) => sum + rating, 0) / reviews.length;
