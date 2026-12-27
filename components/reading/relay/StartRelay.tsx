"use client";

import { useState, useTransition } from "react";
import { startRelay, type Problem } from "@/app/(app)/read/relay/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

const field =
  "mt-1 h-12 w-full cursor-pointer rounded-control border border-line bg-surface px-3 text-ink";

export function StartRelay({
  books,
  friends,
}: {
  books: { slug: string; title: string }[];
  friends: { id: string; name: string }[];
}) {
  const t = useI18n().messages.relay;
  const [book, setBook] = useState(books[0]?.slug ?? "");
  const [friend, setFriend] = useState(friends[0]?.id ?? "");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, start] = useTransition();

  return (
    <form
      className="mt-4 grid gap-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        setProblem(null);
        start(async () => setProblem(await startRelay(book, friend)));
      }}
    >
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
      <Button variant="quiet" disabled={busy} className="sm:col-span-2">
        {t.start}
      </Button>
      <p role="status" className="text-danger sm:col-span-2">
        {problem && t[problem]}
      </p>
    </form>
  );
}
