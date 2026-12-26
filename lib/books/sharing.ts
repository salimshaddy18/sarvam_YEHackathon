import "server-only";
import type { SharingFriend } from "@/components/library/BookSharing";
import { getMessages } from "@/lib/i18n/server";
import { getSupabase } from "@/lib/supabase/server";

/** The owner's friends, and which of them can read this book. */
export async function getSharing(
  slug: string,
  me: string,
): Promise<SharingFriend[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { auth } = await getMessages();
  const [links, shares] = await Promise.all([
    supabase
      .from("friendships")
      .select(
        "requester, addressee, from:profiles!friendships_requester_fkey(username, display_name), to:profiles!friendships_addressee_fkey(username, display_name)",
      )
      .eq("status", "accepted")
      .order("created_at"),
    supabase.from("book_shares").select("user_id").eq("slug", slug),
  ]);
  const reads = new Set((shares.data ?? []).map(({ user_id }) => user_id));
  return (links.data ?? []).map((link) => {
    const mine = link.requester === me;
    const { username, display_name } = mine ? link.to : link.from;
    const id = mine ? link.addressee : link.requester;
    const known = username.startsWith("guest_") ? auth.guestName : username;
    return { id, name: display_name || known, reads: reads.has(id) };
  });
}
