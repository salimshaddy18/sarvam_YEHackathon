"use client";

import Link from "next/link";
import { useState } from "react";
import { EmoteArt, Scraps } from "@/components/battle/Emote";
import { BookBuddy } from "@/components/library/BookBuddy";
import { Cover } from "@/components/library/Cover";
import { Button, buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { TalkingBook } from "@/components/library/TalkToBook";
import type { Book } from "@/lib/books";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

type Standing = Pick<Book, "slug" | "title" | "author" | "cover">;

/** What the last page needs to know. The page gets it ready with the book. */
export type Ending = {
  book: TalkingBook;
  /** How many books they have finished, with this one. */
  finished: number;
  /** On how many days they read this one, with today. Null if we cannot know. */
  days: number | null;
  /** From the same shelf, the ones they have not finished. */
  next: Standing[];
};

/**
 * After the last page: first the book is celebrated, and only then do we ask
 * what they would like to do next.
 */
export function TheEnd({
  ending,
  open,
  onClose,
  onTalk,
}: {
  ending: Ending;
  open: boolean;
  onClose: () => void;
  /** Opens the talk with the book and its characters. */
  onTalk: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.reader;
  const { book, finished, days, next } = ending;
  // Whoever looks at the last page again has already had the party.
  const [celebrated, setCelebrated] = useState(false);
  const number = new Intl.NumberFormat(localeOf(language));

  return (
    <Sheet
      centred
      open={open}
      onClose={() => {
        setCelebrated(true);
        onClose();
      }}
      title={celebrated ? t.whatNext : messages.book.finished}
      closeLabel={t.closeSheet}
    >
      {open && !celebrated && (
        <div className="relative -mx-6 overflow-clip px-6 text-center">
          <div className="relative mx-auto w-28 pt-2 sm:w-36">
            <Scraps count={40} far={190} />
            <div className="rise">
              <Cover book={book} large />
            </div>
            <EmoteArt
              kind="trophy"
              live
              className="absolute -right-12 -bottom-3 z-20 size-24"
            />
          </div>
          <p className="mt-6 font-serif text-title font-medium text-balance text-accent">
            {t.cheer}
          </p>
          <p className="mt-2 text-pretty break-words">
            {fill(t.cheerText, { title: book.title })}
          </p>
          <dl className="mt-6 flex justify-center gap-8">
            {[
              [t.booksFinished, finished],
              ...(days === null ? [] : [[t.daysWithBook, days]]),
            ].map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-1 flex-col-reverse justify-end">
                <dt className="text-sm text-balance text-muted">{label}</dt>
                <dd className="font-serif text-title font-medium">
                  {number.format(Number(value))}
                </dd>
              </div>
            ))}
          </dl>
          <Button
            type="button"
            className="mt-6 w-full"
            onClick={() => setCelebrated(true)}
          >
            {t.whatNext}
          </Button>
        </div>
      )}
      {open && celebrated && (
        <div className="rise">
          {next.length > 0 && (
            <section aria-labelledby="like-this">
              <h3 id="like-this" className="text-pretty text-muted">
                {fill(t.likeThis, { title: book.title })}
              </h3>
              <ul className="mt-4 grid grid-cols-3 items-end gap-4">
                {next.map((other) => (
                  <li key={other.slug}>
                    <Link
                      href={`/book/${other.slug}`}
                      className="block transition-transform duration-(--base) ease-glide hover:-translate-y-1 active:scale-[0.98]"
                    >
                      <Cover book={other} />
                      <span className="mt-2 line-clamp-2 min-h-10 text-sm font-medium break-words">
                        {other.title}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className={`grid gap-3 ${next.length > 0 ? "mt-6" : ""}`}>
            <Link
              href={`/read/ending/${book.slug}`}
              className={buttonStyle("primary")}
            >
              {messages.ending.link}
            </Link>
            <Button
              type="button"
              variant="quiet"
              onClick={onTalk}
              className="gap-2"
            >
              <span className="w-8 shrink-0">
                <BookBuddy book={book} />
              </span>
              {messages.talk.title}
            </Button>
            <Link href="/library" className={buttonStyle("quiet")}>
              {t.findNext}
            </Link>
            <Link href={`/book/${book.slug}`} className={buttonStyle("quiet")}>
              {t.close}
            </Link>
          </div>
        </div>
      )}
    </Sheet>
  );
}
