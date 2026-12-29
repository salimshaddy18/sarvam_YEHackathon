"use client";

import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { useShelf } from "@/components/reading/shelf";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import type { ShelfBook } from "./authors";
import { Section } from "./Section";

/** The books you liked, the authors you follow and the reviews you gave. */
export function Activity({
  username,
  onDevice,
  books,
}: {
  username: string;
  onDevice: boolean;
  books: ShelfBook[];
}) {
  const { profile: t, marks, reading } = useI18n().messages;
  const { shelf, problem } = useShelf(username, onDevice);
  if (!shelf)
    return <div aria-hidden className="mb-8 h-24 rounded-control bg-line" />;

  const marked = books.flatMap((book) => {
    const mine = shelf.books[book.slug];
    return mine ? [{ book, mine }] : [];
  });
  const authors = shelf.authors.flatMap(
    (slug) => books.find((book) => book.authorSlug === slug) ?? [],
  );

  const liked = marked.filter(({ mine }) => mine.liked);
  const reviewed = marked.flatMap(({ book, mine }) =>
    mine.review ? [{ book, review: mine.review }] : [],
  );

  return (
    <>
      {problem && (
        <p role="alert" className="pb-8 text-danger">
          {marks[problem]}
        </p>
      )}
      <Section id="liked" title={t.likedBooks}>
        {liked.length === 0 ? (
          <EmptyState kind="lamp" text={t.noLiked}>
            <Link href="/library" className={buttonStyle("quiet")}>
              {reading.emptyAction}
            </Link>
          </EmptyState>
        ) : (
          <ul className="flex flex-wrap gap-4 sm:gap-6">
            {liked.map(({ book }) => (
              <li key={book.slug} className="w-20 sm:w-24">
                <Link href={`/book/${book.slug}`} className="block">
                  <Cover book={book} />
                  <span className="mt-2 line-clamp-2 text-sm font-medium break-words">
                    {book.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="favourites" title={t.favouriteAuthors}>
        {authors.length === 0 ? (
          <EmptyState kind="globe" text={t.noAuthors} />
        ) : (
          <ul className="flex flex-wrap gap-2">
            {authors.map((book) => (
              <li key={book.authorSlug} className="min-w-0">
                <Link
                  href={`/author/${book.authorSlug}`}
                  className="inline-flex min-h-11 max-w-full items-center rounded-control border border-line px-4 text-sm font-medium text-accent hover:border-muted"
                >
                  <span className="truncate">{book.author}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="your-reviews" title={t.yourReviews}>
        {reviewed.length === 0 ? (
          <EmptyState kind="mug" text={t.noReviews} />
        ) : (
          <ul className="grid gap-6">
            {reviewed.map(({ book, review }) => (
              <li key={book.slug}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <Link
                    href={`/book/${book.slug}`}
                    className="inline-flex min-h-11 items-center font-serif font-medium"
                  >
                    {book.title}
                  </Link>
                  <span className="text-sm text-muted">
                    {fill(t.ratingOf, { rating: review.rating })}
                  </span>
                </p>
                <p className="mt-1 break-words">{review.text}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
