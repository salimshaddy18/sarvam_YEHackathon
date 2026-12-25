"use client";

import Link from "next/link";
import type { Book } from "./sample-book";
import { useReading } from "./storage";

/** The books on your desk: the ones you are reading and the ones you finished. */
export function MyBooks({ book }: { book: Book }) {
  const [reading] = useReading(book.id);
  if (!reading)
    return (
      <div
        role="status"
        aria-label="Loading your books"
        className="mt-8 h-24 rounded-control bg-line"
      />
    );

  const finished = reading.page >= book.pages.length;
  const row = (
    <Link
      href={`/read/${book.id}`}
      className="mt-4 block border-b border-line py-4 transition-transform duration-(--fast) ease-glide active:scale-[0.98]"
    >
      <span className="block font-serif text-book font-medium">{book.title}</span>
      <span className="block text-muted">{book.author}</span>
      <span className="mt-2 block text-sm font-medium text-accent">
        {finished
          ? "Read again"
          : `Continue on page ${reading.page} of ${book.pages.length}`}
      </span>
    </Link>
  );

  return (
    <>
      <section className="mt-8">
        <h2 className="font-serif text-section font-medium">Reading now</h2>
        {finished ? (
          <p className="mt-4 text-muted">
            Nothing open right now. Find your next book in the Library.
          </p>
        ) : (
          row
        )}
      </section>
      <section className="mt-8">
        <h2 className="font-serif text-section font-medium">Finished</h2>
        {finished ? (
          row
        ) : (
          <p className="mt-4 text-muted">Books you finish will rest here.</p>
        )}
      </section>
    </>
  );
}
