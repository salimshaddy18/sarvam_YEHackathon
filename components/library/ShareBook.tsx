"use client";

import { Check, Link2, Share2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { sendBook } from "@/app/(app)/book/actions";
import { buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { SendingFriend } from "@/lib/books/sharing";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** Sends a book to a friend here, or its link to anyone anywhere. */
export function ShareBook({
  slug,
  title,
  friends,
}: {
  slug: string;
  title: string;
  friends: SendingFriend[];
}) {
  const { messages } = useI18n();
  const { shareBook: t, sharing } = messages;
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(
    () => new Set(friends.flatMap(({ id, sent }) => (sent ? [id] : []))),
  );
  const [status, setStatus] = useState<"copied" | "failed" | null>(null);
  const [working, start] = useTransition();

  const send = (id: string) =>
    start(async () => {
      setStatus(null);
      if (await sendBook(slug, id).catch(() => false))
        setSent((now) => new Set(now).add(id));
      else setStatus("failed");
    });

  async function shareLink() {
    setStatus(null);
    const url = `${location.origin}/book/${slug}`;
    // Phones have their own list of apps to share with. Computers copy.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatus(null);
          setOpen(true);
        }}
        className={`gap-2 ${buttonStyle("quiet")}`}
      >
        <Share2 aria-hidden size={20} strokeWidth={1.5} />
        {t.share}
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.title}
        closeLabel={messages.reader.closeSheet}
      >
        <p className="font-serif text-book break-words">{title}</p>
        <h3 className="mt-6 font-medium">{t.toFriend}</h3>
        {friends.length === 0 ? (
          <>
            <p className="mt-1 text-muted">{sharing.noFriends}</p>
            <Link
              href="/profile?tab=friends"
              className="inline-flex min-h-11 items-center font-medium text-accent"
            >
              {sharing.addFriends}
            </Link>
          </>
        ) : (
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {friends.map(({ id, name }) => (
              <li
                key={id}
                className="flex min-h-14 items-center justify-between gap-4 py-1"
              >
                <span className="min-w-0 break-words">{name}</span>
                {sent.has(id) ? (
                  <span
                    role="status"
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-muted"
                  >
                    <Check aria-hidden size={20} strokeWidth={1.5} />
                    {t.sent}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={working}
                    aria-label={fill(t.sendTo, { name })}
                    onClick={() => send(id)}
                    className="min-h-11 shrink-0 cursor-pointer rounded-control border border-line px-4 text-sm font-medium text-accent hover:border-muted disabled:opacity-60"
                  >
                    {t.send}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <h3 className="mt-6 font-medium">{t.elsewhere}</h3>
        <button
          type="button"
          onClick={shareLink}
          className={`mt-2 w-full gap-2 ${buttonStyle("quiet")}`}
        >
          <Link2 aria-hidden size={20} strokeWidth={1.5} />
          {t.link}
        </button>
        <p
          role="status"
          className={`mt-4 ${status === "failed" ? "text-danger" : "text-muted"}`}
        >
          {status && t[status]}
        </p>
      </Sheet>
    </>
  );
}
