"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ReaderBook } from "@/components/card/ReaderBook";
import { db, myId } from "@/components/reading/db";
import { Button, buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { playerName, type Room } from "@/lib/battle/shared";
import { titleOf, toCard, type Card } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";
import { newsEvent } from "./useNews";

type Friend = { id: string; name: string; username: string; card: Card };

const person = "id, username, display_name, genres, motto, emblem, frame, ink, card_made_at";

async function getFriends(): Promise<Friend[] | null> {
  const me = await myId();
  const result = await db()
    ?.from("friendships")
    .select(
      `requester, from:profiles!friendships_requester_fkey(${person}), to:profiles!friendships_addressee_fkey(${person})`,
    )
    .eq("status", "accepted")
    .order("created_at");
  if (!me || !result?.data) return null;
  type Person = { id: string; username: string; display_name: string; ink: string; card_made_at: string | null };
  return (result.data as unknown as { requester: string; from: Person; to: Person }[]).map((link) => {
    const them = link.requester === me ? link.to : link.from;
    return {
      id: them.id,
      username: them.username,
      name: them.display_name,
      // The database starts everyone on green. Nobody has chosen that yet.
      card: toCard({ ...them, ink: them.card_made_at ? them.ink : undefined }),
    };
  });
}

/** Friends to call into this room. Each one sees it on their screen at once. */
export function InviteFriends({ room }: { room: Room }) {
  const { battle: t, auth, profile, card } = useI18n().messages;
  const [friends, setFriends] = useState<Friend[] | "failed" | null>(null);
  const [sent, setSent] = useState<Record<string, "sending" | "sent" | "failed">>({});

  const load = useCallback(() => {
    getFriends().then((list) => setFriends((now) => list ?? now ?? "failed"));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(newsEvent, load);
    return () => window.removeEventListener(newsEvent, load);
  }, [load]);

  const send = async (id: string) => {
    setSent((now) => ({ ...now, [id]: "sending" }));
    const result = await db()?.rpc("invite_friend", { p_code: room.code, p_friend: id });
    setSent((now) => ({ ...now, [id]: result?.data ? "sent" : "failed" }));
  };

  if (!friends) return <div aria-hidden className="h-24 rounded-control bg-line" />;
  if (friends === "failed")
    return (
      <p role="alert" className="text-danger">
        {t.errors.failed}
      </p>
    );
  if (friends.length === 0)
    return (
      <EmptyState kind="lamp" text={t.friends.none}>
        <Link href="/profile?tab=friends" className={buttonStyle("quiet")}>
          {profile.friends}
        </Link>
      </EmptyState>
    );

  return (
    <ul className="divide-y divide-line border-y border-line">
      {friends.map((friend) => {
        const name = playerName(friend, auth.guestName);
        const state = sent[friend.id];
        const here = room.players.some(({ id }) => id === friend.id);
        return (
          <li key={friend.id} className="flex items-center gap-4 py-3">
            <span aria-hidden className="w-12 shrink-0">
              <ReaderBook card={friend.card} title={titleOf({ ...friend.card, moment: null }, card)} name="" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium break-words">{name}</p>
              {state === "failed" && !here && (
                <p role="alert" className="text-sm text-danger">
                  {t.friends.failed}
                </p>
              )}
            </div>
            {here || state === "sent" ? (
              <p role="status" className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-medium text-accent">
                <Check aria-hidden size={20} strokeWidth={1.5} />
                {here ? t.friends.here : t.friends.sent}
              </p>
            ) : (
              <Button
                type="button"
                variant="quiet"
                disabled={state === "sending"}
                onClick={() => send(friend.id)}
                aria-label={`${t.friends.send}: ${name}`}
                className="shrink-0 px-4"
              >
                {t.friends.send}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
