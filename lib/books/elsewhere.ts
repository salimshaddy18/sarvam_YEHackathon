// Books that BookedIn does not have, as Open Library knows them. Safe to use in
// the browser.

export type OtherBook = {
  /** Open Library's name for the book, such as OL45804W. */
  work: string;
  title: string;
  author: string;
  /** Null when Open Library has no picture. */
  cover: string | null;
  year: number | null;
  pages: number | null;
  /** Short codes, such as "en" and "hi". */
  languages: string[];
  rating: number | null;
  /** Where anyone may read the whole book for free. */
  free: string | null;
};

export const isWork = (value: string) => /^OL\d{1,12}W$/.test(value);

/** Fewer letters than this find too many books. */
export const leastLetters = 3;
export const mostLetters = 100;
