"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { Book } from "@/lib/books";
import { Cover } from "./Cover";
import { CoverMorph } from "./CoverMorph";

/** A book you can take off the shelf. Its cover glides into the book page. */
export function BookLink({
  book,
  query = "",
  morph = true,
}: {
  book: Book;
  query?: string;
  /** Off: the cover stays still unless this very copy is tapped. */
  morph?: boolean;
}) {
  const [tapped, setTapped] = useState(false);
  // A thicker book has more pages showing along its edge.
  const thickness = Math.min(8, 2 + Math.round(book.pages / 100));
  // Books on a shelf share a height. Their widths differ, as real ones do.
  const ratio = { "--ratio": book.cover.width / book.cover.height };

  return (
    <Link
      href={`/book/${book.slug}${query}`}
      prefetch
      onNavigate={() => setTapped(true)}
      id={book.slug}
      style={ratio as CSSProperties}
      className="group block w-[calc(192px*var(--ratio))] scroll-mt-24 lg:w-[calc(216px*var(--ratio))]"
    >
      <div className="relative transition-transform duration-(--base) ease-glide group-hover:-translate-y-2 group-active:scale-[0.98]">
        <div
          aria-hidden
          className="absolute inset-y-1 right-0 rounded-r-[2px] border border-line bg-surface"
          style={{ width: 12, transform: `translateX(${thickness}px)` }}
        />
        {/* React only frees a name when its component goes, hence the key. */}
        <CoverMorph
          key={morph ? "named" : "still"}
          slug={book.slug}
          active={morph || tapped}
        >
          <div className="relative">
            <Cover book={book} />
          </div>
        </CoverMorph>
      </div>
      <div className="mt-6">
        <p className="line-clamp-2 font-serif font-medium">{book.title}</p>
        <p className="mt-1 text-sm text-muted">{book.author}</p>
      </div>
    </Link>
  );
}
