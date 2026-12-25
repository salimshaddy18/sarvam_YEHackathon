"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useShelf } from "@/components/reading/shelf";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import type { ShelfBook } from "./authors";

const link = "flex min-h-12 items-center text-accent";

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: ReactNode[];
}) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-section font-medium">{title}</h2>
      {children.length === 0 ? (
        <p className="mt-2 text-muted">{empty}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">{children}</ul>
      )}
    </section>
  );
}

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
  const { profile: t, marks } = useI18n().messages;
  const { shelf, problem } = useShelf(username, onDevice);
  if (!shelf)
    return <div aria-hidden className="mt-8 h-24 rounded-control bg-line" />;

  const marked = books.flatMap((book) => {
    const mine = shelf.books[book.slug];
    return mine ? [{ book, mine }] : [];
  });
  const authors = shelf.authors.flatMap(
    (slug) => books.find((book) => book.authorSlug === slug) ?? [],
  );

  return (
    <>
      {problem && (
        <p role="alert" className="mt-8 text-danger">
          {marks[problem]}
        </p>
      )}
      <Section title={t.likedBooks} empty={t.noLiked}>
        {marked
          .filter(({ mine }) => mine.liked)
          .map(({ book }) => (
            <li key={book.slug}>
              <Link href={`/book/${book.slug}`} className={link}>
                {book.title}
              </Link>
            </li>
          ))}
      </Section>
      <Section title={t.favouriteAuthors} empty={t.noAuthors}>
        {authors.map((book) => (
          <li key={book.authorSlug}>
            <Link href={`/author/${book.authorSlug}`} className={link}>
              {book.author}
            </Link>
          </li>
        ))}
      </Section>
      <Section title={t.yourReviews} empty={t.noReviews}>
        {marked.flatMap(({ book, mine }) =>
          mine.review ? (
            <li key={book.slug} className="py-4">
              <p className="text-sm font-medium">
                <Link href={`/book/${book.slug}`} className="text-accent">
                  {book.title}
                </Link>{" "}
                · {fill(t.ratingOf, { rating: mine.review.rating })}
              </p>
              <p className="break-words">{mine.review.text}</p>
            </li>
          ) : (
            []
          ),
        )}
      </Section>
    </>
  );
}
