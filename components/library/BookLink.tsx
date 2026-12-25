import Link from "next/link";
import { ViewTransition } from "react";
import type { Book } from "@/lib/books";
import { Cover } from "./Cover";

/** A book you can take off the shelf. Its cover glides into the book page. */
export function BookLink({ book, query = "" }: { book: Book; query?: string }) {
  // A thicker book has more pages showing along its edge.
  const thickness = Math.min(8, 2 + Math.round(book.pages / 100));

  return (
    <Link
      href={`/book/${book.slug}${query}`}
      prefetch
      id={book.slug}
      className="group block w-32 scroll-mt-24 lg:w-36"
    >
      <div className="relative transition-transform duration-(--base) ease-glide group-hover:-translate-y-2 group-active:scale-[0.98]">
        <div
          aria-hidden
          className="absolute inset-y-1 right-0 rounded-r-[2px] border border-line bg-surface"
          style={{ width: 12, transform: `translateX(${thickness}px)` }}
        />
        <ViewTransition
          name={`cover-${book.slug}`}
          share="morph"
          default="none"
        >
          <div className="relative">
            <Cover book={book} sizes="144px" />
          </div>
        </ViewTransition>
      </div>
      <div className="mt-6">
        <p className="line-clamp-2 font-serif font-medium">{book.title}</p>
        <p className="mt-1 text-sm text-muted">{book.author}</p>
      </div>
    </Link>
  );
}
