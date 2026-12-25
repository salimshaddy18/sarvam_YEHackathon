import { useId } from "react";
import type { Book } from "@/lib/books";
import { BookLink } from "./BookLink";

/** One shelf of standing books. It scrolls sideways when it is full. */
export function Shelf({
  title,
  books,
  query,
}: {
  title: string;
  books: Book[];
  query?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="font-serif text-section font-medium">
        {title}
      </h2>
      <div className="relative mt-2">
        {/* The board: just under a 2:3 cover, so the books stand on it. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-[208px] h-2 rounded-[2px] border-t border-muted/40 bg-line lg:top-[232px]"
        />
        <ul className="relative flex gap-6 overflow-x-auto lg:gap-4 px-2 pt-4 pb-2 [scrollbar-width:none]">
          {books.map((book) => (
            <li key={book.slug} className="shrink-0">
              <BookLink book={book} query={query} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
