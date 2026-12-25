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

/** Makes "Brontë" match "bronte", and फ़ match फ. */
export const searchable = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u093c]/g, "")
    .toLowerCase();
