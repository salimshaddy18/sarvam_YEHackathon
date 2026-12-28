import "server-only";
import { cache } from "react";
import type { SharingFriend } from "@/components/library/BookSharing";
import { getMessages } from "@/lib/i18n/server";
import type { Me } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type Named = { username: string; display_name: string };

/** What to call someone: the name on their card, or their username. */
async function getNaming() {
  const { auth } = await getMessages();
  return ({ username, display_name }: Named) =>
    display_name || (username.startsWith("guest_") ? auth.guestName : username);
}

async function getFriends(me: string) {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const [{ data }, nameOf] = await Promise.all([
    supabase
      .from("friendships")
      .select(
        "requester, addressee, from:profiles!friendships_requester_fkey(username, display_name), to:profiles!friendships_addressee_fkey(username, display_name)",
      )
      .eq("status", "accepted")
      .order("created_at"),
    getNaming(),
  ]);
  return (data ?? []).map((link) => {
    const mine = link.requester === me;
    return {
      id: mine ? link.addressee : link.requester,
      name: nameOf(mine ? link.to : link.from),
    };
  });
}

/** The owner's friends, and which of them can read this private book. */
export async function getSharing(
  slug: string,
  me: string,
): Promise<SharingFriend[]> {
  const supabase = await getSupabase();
  const [friends, shares] = await Promise.all([
    getFriends(me),
    supabase?.from("book_shares").select("user_id").eq("slug", slug),
  ]);
  const reads = new Set((shares?.data ?? []).map(({ user_id }) => user_id));
  return friends.map((friend) => ({ ...friend, reads: reads.has(friend.id) }));
}

export type SendingFriend = { id: string; name: string; sent: boolean };

/** Your friends, and which of them you already sent this book to. */
export async function getSending(
  slug: string,
  user: Me,
): Promise<SendingFriend[]> {
  if (!user.id) return [];
  const supabase = await getSupabase();
  const [friends, tips] = await Promise.all([
    getFriends(user.id),
    supabase
      ?.from("book_tips")
      .select("receiver")
      .match({ sender: user.id, book: slug }),
  ]);
  const sent = new Set((tips?.data ?? []).map(({ receiver }) => receiver));
  return friends.map((friend) => ({ ...friend, sent: sent.has(friend.id) }));
}

/** The books friends sent you, newest first. */
export const getReceived = (user: Me) => readReceived(user.id);

const readReceived = cache(async (me: string | null) => {
  const supabase = me ? await getSupabase() : null;
  if (!supabase || !me) return [];
  const [{ data }, nameOf] = await Promise.all([
    supabase
      .from("book_tips")
      .select(
        "book, sender, from:profiles!book_tips_sender_fkey(username, display_name)",
      )
      .eq("receiver", me)
      .order("created_at", { ascending: false })
      .limit(50),
    getNaming(),
  ]);
  return (data ?? []).map(({ book, sender, from }) => ({
    book,
    sender,
    name: nameOf(from),
  }));
});

/** How many people are waiting for you to accept them. */
export async function countRequests(user: Me) {
  const supabase = user.id ? await getSupabase() : null;
  if (!supabase || !user.id) return 0;
  const { count } = await supabase
    .from("friendships")
    .select("*", { count: "exact", head: true })
    .match({ addressee: user.id, status: "pending" });
  return count ?? 0;
}
