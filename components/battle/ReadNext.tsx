"use client";

import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import type { Book } from "@/lib/books";
import { useI18n } from "@/lib/i18n/client";

/** What the game needs to know about a book in the Library. */
export type Shelved = Pick<Book, "slug" | "cover" | "title" | "author" | "pages"> & {
  /** The author and the title in English, to match those of the game. */
  by: string;
  name: string;
};

/** Library books by the authors of this game, or a few others. */
export function ReadNext({
  library,
  authors,
}: {
  library: Shelved[];
  authors: string[];
}) {
  const t = useI18n().messages.battle;
  const theirs = library.filter((book) => authors.includes(book.by));
  const books = (theirs.length ? theirs : library).slice(0, 4);
  return (
    <section className="mt-12">
      <h2 className="font-serif text-section font-medium">{t.readNext}</h2>
      <ul className="mt-4 grid grid-cols-4 items-end gap-4">
        {books.map((book) => (
          <li key={book.slug}>
            <Link
              href={`/book/${book.slug}`}
              transitionTypes={["forward"]}
              aria-label={book.title}
              className="block transition-transform duration-(--base) ease-glide hover:-translate-y-1 active:scale-[0.98]"
            >
              <Cover book={book} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
