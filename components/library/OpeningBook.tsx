"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { EmblemArt } from "@/components/card/CoverArt";
import type { Book } from "@/lib/books";
import type { Card } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";
import { Cover } from "./Cover";
import { CoverMorph } from "./CoverMorph";

/**
 * The book itself. The cover swings open to show the painting on the left and
 * the first words on the right. On wide screens it opens by itself. On phones
 * it stands smaller until it is opened, so the button to read stays in view.
 */
export function OpeningBook({
  book,
  owner,
  card,
}: {
  book: Book;
  owner: string;
  /** The picture from their own book goes inside the cover. */
  card: Card;
}) {
  const { messages } = useI18n();
  const t = messages.book;
  const { width, height } = book.cover;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!matchMedia("(min-width: 1024px)").matches) return;
    // Let the cover land before it opens.
    const timer = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      style={{ "--spare": `${-96 * (height / width)}px` } as CSSProperties}
      className={`-mx-6 overflow-x-clip lg:mx-0 lg:mb-0 lg:w-[560px] ${open ? "" : "mb-(--spare)"}`}
    >
      {/* The whole book glides, so it can also leave while it is open. */}
      <CoverMorph slug={book.slug}>
        <div
          style={{ aspectRatio: `${width} / ${height}` }}
          className={`relative mx-auto w-60 origin-top transition-transform duration-(--open) ease-glide perspective-[1800px] lg:mr-0 lg:w-[280px] lg:scale-100 ${open ? "" : "scale-60"}`}
        >
          <div className="paper page absolute inset-0 rounded-r-cover border border-line px-6 py-8 text-center">
            <p
              lang={book.textLanguage}
              className="font-serif text-base font-medium text-balance"
            >
              {book.originalTitle}
            </p>
            <div
              aria-hidden
              className="mx-auto mt-2 w-12 border-t-[3px] border-double border-muted"
            />
            <p
              lang={book.textLanguage}
              className="mt-4 text-left font-serif text-base first-letter:float-left first-letter:pr-2 first-letter:text-[48px] first-letter:leading-[44px] first-letter:text-accent lg:mt-6 lg:text-[18px] lg:leading-[28px]"
            >
              {book.opening}
            </p>
          </div>

          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? t.close : t.open}
            onClick={() => setOpen(!open)}
            className={`absolute inset-0 origin-left cursor-pointer transition-transform duration-(--open) ease-glide transform-3d ${open ? "-rotate-y-180" : ""}`}
          >
            <span className="block backface-hidden">
              <Cover book={book} large />
            </span>
            {/* The button has a name of its own, so its words are only a picture. */}
            <span aria-hidden className="absolute inset-0 block rotate-y-180 overflow-hidden rounded-l-cover border border-line bg-surface p-3 backface-hidden">
              <span className="relative block h-full">
                {book.classic && (
                  <Image
                    src={`/paintings/${book.slug}.jpg`}
                    alt=""
                    fill
                    sizes="280px"
                    className="object-cover"
                  />
                )}
                <span className="absolute inset-x-6 bottom-6 bg-surface px-4 py-3 text-center">
                  {card.made && (
                    <EmblemArt
                      emblem={card.emblem}
                      className="mx-auto mb-2 w-14 text-accent"
                    />
                  )}
                  <span className="block text-sm text-muted">
                    {t.belongsTo}
                  </span>
                  <span className="mt-1 block font-serif text-book font-medium break-words">
                    {owner}
                  </span>
                </span>
              </span>
            </span>
          </button>
        </div>
      </CoverMorph>
    </div>
  );
}
