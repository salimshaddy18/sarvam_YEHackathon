import { getBooks } from "@/lib/books";
import type { Language } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";

/** Each book with its author's name and address, in the reader's language. */
export function getShelfBooks(language: Language, messages: Messages) {
  const english = new Map(
    getBooks("en", messages).map((book) => [book.slug, book.author]),
  );
  return getBooks(language, messages).map(({ slug, title, author }) => ({
    slug,
    title,
    author,
    authorSlug: english
      .get(slug)!
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
  }));
}

export type ShelfBook = ReturnType<typeof getShelfBooks>[number];
