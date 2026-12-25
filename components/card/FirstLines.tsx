"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Cover } from "@/components/library/Cover";
import type { Genre } from "@/lib/books/shared";
import { blindLines, firstLine } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import type { MakerBook } from "./CardMaker";

const shown = 3;

/** Three first lines, with no names. Choosing one reveals its book. */
export function FirstLines({
  books,
  favourites,
  chosen,
  onPick,
}: {
  books: MakerBook[];
  favourites: Genre[];
  chosen: string;
  onPick: (slug: string) => void;
}) {
  const t = useI18n().messages.card;
  // An earlier choice comes first, then lines from their favourite shelves.
  // The order is set once, so nothing moves under someone's finger.
  const [lines] = useState(() => {
    const score = (book: MakerBook) =>
      book.slug === chosen
        ? -1
        : book.genres.some((genre) => favourites.includes(genre))
          ? 0
          : 1;
    return blindLines
      .flatMap((slug) => books.find((book) => book.slug === slug) ?? [])
      .sort((a, b) => score(a) - score(b));
  });
  const [from, setFrom] = useState(0);
  const picked = lines.find((book) => book.slug === chosen);

  return (
    <>
      <div
        key={from}
        role="radiogroup"
        aria-label={t.questions.line}
        className="rise grid gap-2"
      >
        {lines.slice(from, from + shown).map((book) => (
          <label
            key={book.slug}
            className="flex cursor-pointer items-center gap-4 rounded-control border border-line bg-surface p-4 transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98] has-checked:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="first-line"
              checked={chosen === book.slug}
              onChange={() => onPick(book.slug)}
              className="sr-only"
            />
            <span
              lang="en"
              className="min-w-0 flex-1 font-serif text-[18px] leading-7"
            >
              {firstLine(book.opening)}
            </span>
            {chosen === book.slug && (
              <span aria-hidden className="rise block w-12 shrink-0">
                <Cover book={book} />
              </span>
            )}
          </label>
        ))}
      </div>
      <p role="status" className="mt-4 min-h-6 font-medium text-accent">
        {picked &&
          fill(t.reveal, { title: picked.title, author: picked.author })}
      </p>
      <button
        type="button"
        onClick={() => setFrom((from + shown) % lines.length)}
        className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-accent"
      >
        <RefreshCw aria-hidden size={16} strokeWidth={1.5} />
        {t.moreLines}
      </button>
    </>
  );
}
