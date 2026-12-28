"use client";

import { useState, useTransition } from "react";
import { startRelay, type Problem } from "@/app/(app)/read/relay/actions";
import { Cover } from "@/components/library/Cover";
import { Button } from "@/components/ui/Button";
import type { Book } from "@/lib/books";
import { useI18n } from "@/lib/i18n/client";

const field =
  "mt-1 h-12 w-full cursor-pointer rounded-control border border-line bg-surface px-3 text-ink";

export function StartRelay({
  books,
  friends,
  main,
}: {
  books: Pick<Book, "slug" | "title" | "author" | "cover">[];
  friends: { id: string; name: string }[];
  /** Whether this is the main action of the screen. */
  main: boolean;
}) {
  const t = useI18n().messages.relay;
  const [book, setBook] = useState(books[0]?.slug ?? "");
  const [friend, setFriend] = useState(friends[0]?.id ?? "");
  const [problem, setProblem] = useState<Problem | null>(null);
  const chosen = books.find(({ slug }) => slug === book);
  const [busy, start] = useTransition();

  return (
    <form
      className="flex items-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setProblem(null);
        start(async () => setProblem(await startRelay(book, friend)));
      }}
    >
      <div className="w-24 shrink-0 pt-6">
        {chosen && <Cover key={chosen.slug} book={chosen} />}
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-4">
        <label className="min-w-0 text-sm text-muted">
          {t.book}
          <select
            value={book}
            onChange={(event) => setBook(event.target.value)}
            className={field}
          >
            {books.map(({ slug, title }) => (
              <option key={slug} value={slug}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-sm text-muted">
          {t.partner}
          <select
            value={friend}
            onChange={(event) => setFriend(event.target.value)}
            className={field}
          >
            {friends.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
            <option value="">{t.alone}</option>
          </select>
        </label>
        <Button variant={main ? "primary" : "quiet"} disabled={busy}>
          {t.start}
        </Button>
        <p role="status" className="text-danger empty:hidden">
          {problem && t[problem]}
        </p>
      </div>
    </form>
  );
}
