import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { getReceived } from "@/lib/books/sharing";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";
import type { ShelfBook } from "./authors";
import { PutAway } from "./PutAway";
import { Section } from "./Section";

/** The books your friends think you would like. */
export async function FromFriends({
  user,
  books,
}: {
  user: User;
  books: ShelfBook[];
}) {
  const [{ shareBook: t }, received] = await Promise.all([
    getMessages(),
    getReceived(user),
  ]);
  // A book may have been taken down since.
  const rows = received.flatMap((tip) => {
    const book = books.find(({ slug }) => slug === tip.book);
    return book ? [{ ...tip, book }] : [];
  });
  if (rows.length === 0) return null;
  return (
    <Section id="from-friends" title={t.fromFriends}>
      <ul className="-my-4 divide-y divide-line">
        {rows.map(({ book, sender, name }) => (
          <li
            key={`${sender} ${book.slug}`}
            className="flex items-center gap-4 py-4"
          >
            <Link
              href={`/book/${book.slug}`}
              prefetch
              className="flex min-w-0 flex-1 items-center gap-4"
            >
              <span aria-hidden className="w-16 shrink-0">
                <Cover book={book} />
              </span>
              <span className="min-w-0">
                <span className="block font-serif font-medium break-words">
                  {book.title}
                </span>
                <span className="block text-sm break-words text-muted">
                  {book.author}
                </span>
                <span className="mt-2 block text-sm break-words">
                  {fill(t.from, { name })}
                </span>
              </span>
            </Link>
            <PutAway slug={book.slug} sender={sender} title={book.title} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
