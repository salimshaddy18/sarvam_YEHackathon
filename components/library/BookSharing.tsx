"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { takeDownBook } from "@/app/(app)/author/desk/actions";
import { shareBook, stopSharing } from "@/app/(app)/library/add/actions";
import { Button, buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

export type SharingFriend = { id: string; name: string; reads: boolean };
const mostFriends = 5;

/** Who can see a private book. Its owner picks friends, or removes it. */
export function BookSharing({
  slug,
  title,
  friends,
}: {
  slug: string;
  title: string;
  /** Every friend of the owner. Null when a friend shared this book with you. */
  friends: SharingFriend[] | null;
}) {
  const { messages } = useI18n();
  const t = messages.sharing;
  const router = useRouter();
  const [open, setOpen] = useState<"friends" | "remove" | null>(null);
  const [problem, setProblem] = useState<"failed" | "full" | null>(null);
  const [working, start] = useTransition();
  const [shown, show] = useOptimistic(
    friends ?? [],
    (now, changed: SharingFriend) =>
      now.map((friend) => (friend.id === changed.id ? changed : friend)),
  );
  const readers = shown.filter((friend) => friend.reads);

  const toggle = (friend: SharingFriend) =>
    start(async () => {
      setProblem(null);
      show({ ...friend, reads: !friend.reads });
      const result = friend.reads
        ? (await stopSharing(slug, friend.id).catch(() => false))
          ? "shared"
          : "failed"
        : await shareBook(slug, friend.id).catch(() => "failed" as const);
      if (result !== "shared") setProblem(result);
    });

  const remove = () =>
    start(async () => {
      const gone = await (
        friends ? takeDownBook(slug) : stopSharing(slug)
      ).catch(() => false);
      if (gone) router.replace("/library");
      else setProblem("failed");
    });

  const alert = problem && (
    <p role="alert" className="mt-4 text-danger">
      {t[problem]}
    </p>
  );

  return (
    <div className="mt-6 border-t border-line pt-4">
      <p className="flex gap-3 text-sm text-muted">
        <Lock
          aria-hidden
          size={20}
          strokeWidth={1.5}
          className="shrink-0 text-accent"
        />
        {!friends
          ? t.withYou
          : readers.length > 0
            ? fill(t.withFriends, {
                names: readers.map(({ name }) => name).join(", "),
              })
            : t.onlyYou}
      </p>
      <div className="mt-1 flex flex-wrap gap-x-6">
        {friends && (
          <button
            type="button"
            onClick={() => setOpen("friends")}
            className="min-h-11 cursor-pointer text-sm font-medium text-accent"
          >
            {t.share}
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen("remove")}
          className="min-h-11 cursor-pointer text-sm font-medium text-danger"
        >
          {friends ? t.remove : t.giveBack}
        </button>
      </div>

      <Sheet
        open={open === "friends"}
        onClose={() => setOpen(null)}
        title={t.share}
        closeLabel={messages.reader.closeSheet}
      >
        <p className="text-muted">{fill(t.hint, { count: mostFriends })}</p>
        {shown.length === 0 ? (
          <>
            <p className="mt-4">{t.noFriends}</p>
            <Link
              href="/profile?tab=friends"
              className={`mt-4 ${buttonStyle("quiet")}`}
            >
              {t.addFriends}
            </Link>
          </>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {shown.map((friend) => (
              <li key={friend.id}>
                <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4">
                  <span className="min-w-0 break-words">{friend.name}</span>
                  <input
                    type="checkbox"
                    checked={friend.reads}
                    disabled={
                      working ||
                      (!friend.reads && readers.length >= mostFriends)
                    }
                    onChange={() => toggle(friend)}
                    className="size-5 shrink-0 accent-accent"
                  />
                </label>
              </li>
            ))}
          </ul>
        )}
        {alert}
      </Sheet>

      <Sheet
        open={open === "remove"}
        onClose={() => setOpen(null)}
        title={friends ? t.remove : t.giveBack}
        closeLabel={messages.reader.closeSheet}
      >
        <p className="break-words">
          {fill(friends ? t.removeAsk : t.giveBackAsk, { title })}
        </p>
        {alert}
        <div className="mt-6 grid gap-3">
          <Button type="button" onClick={() => setOpen(null)}>
            {messages.author.keep}
          </Button>
          <button
            type="button"
            disabled={working}
            onClick={remove}
            className="min-h-12 cursor-pointer font-medium text-danger disabled:opacity-60"
          >
            {friends ? t.remove : t.giveBack}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
