import { useId } from "react";
import type { Book } from "@/lib/books";
import { BookLink } from "./BookLink";

/** One shelf of standing books. It scrolls sideways when it is full. */
export function Shelf({
  title,
  books,
  query,
  lifted,
  still = false,
}: {
  title: string;
  books: Book[];
  query?: string;
  /** A book whose other copy on the page is the one that moves. */
  lifted?: string | null;
  /** Covers stay put as the page changes, except the one that is tapped. */
  still?: boolean;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="font-serif text-section font-medium">
        {title}
      </h2>
      <div className="relative mt-2">
        {/* The board: just under the covers, so the books stand on it. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-[208px] h-2 rounded-[2px] border-t border-muted/40 bg-line lg:top-[232px]"
        />
        <ul className="relative flex gap-6 overflow-x-auto px-2 pt-4 pb-2 [scrollbar-width:none]">
          {books.map((book) => (
            <li key={book.slug} className="shrink-0">
              <BookLink
                book={book}
                query={query}
                morph={!still && book.slug !== lifted}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
