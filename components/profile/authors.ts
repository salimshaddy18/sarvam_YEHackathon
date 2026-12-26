import { getAllBooks } from "@/lib/books/library";

/** Each book with its author's name and address, in the reader's language. */
export const getShelfBooks = async () =>
  (await getAllBooks()).map(({ slug, title, author, authorSlug, cover }) => ({
    slug,
    title,
    author,
    authorSlug,
    cover,
  }));

export type ShelfBook = Awaited<ReturnType<typeof getShelfBooks>>[number];
