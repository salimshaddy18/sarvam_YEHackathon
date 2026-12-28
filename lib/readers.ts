import "server-only";
import { toCard, type Card } from "./card";
import { getMessages } from "./i18n/server";
import { getSupabase } from "./supabase/server";

/** What the database tells about someone. The rest is missing when it is closed. */
type ReaderRow = {
  id: string;
  username: string;
  display_name: string;
  ink: string;
  card_made_at: string | null;
  beloved_book?: string;
  state?: "friend" | "asked" | "asking" | null;
  open?: boolean;
  likes?: string[];
};

export type Reader = {
  id: string;
  name: string;
  card: Card;
  state: "friend" | "asked" | "asking" | null;
  /** Whether you may see more than the name and the cover. */
  open: boolean;
  likes: string[];
};

async function toReader(data: unknown): Promise<Reader | null> {
  const row = data as ReaderRow | null;
  if (!row) return null;
  const { auth } = await getMessages();
  const guest = row.username.startsWith("guest_");
  return {
    id: row.id,
    name: row.display_name || (guest ? auth.guestName : row.username),
    card: toCard({
      ...row,
      belovedBook: row.beloved_book,
      // The database starts everyone on green. Nobody has chosen that yet.
      ink: row.card_made_at ? row.ink : undefined,
    }),
    state: row.state ?? null,
    open: row.open ?? false,
    likes: row.likes ?? [],
  };
}

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** A real person. The database decides how much of them you see. */
export async function getReader(id: string) {
  if (!uuid.test(id)) return null;
  const supabase = await getSupabase();
  const result = await supabase?.rpc("reader_profile", { p_reader: id });
  if (result?.error) throw new Error("The reader could not be read.");
  return toReader(result?.data ?? null);
}

/** Who shared this friend link. Null when it is old or made up. */
export async function getInviter(code: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("friend_link_from", { p_code: code });
  if (result?.error) throw new Error("The link could not be read.");
  return toReader(result?.data ?? null);
}
