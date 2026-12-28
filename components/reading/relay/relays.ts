import "server-only";
import { cache } from "react";
import type { Me } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type Name = { username: string };

export type RelayRow = {
  id: string;
  book: string;
  chapter: number;
  chapters: number;
  stage: string;
  /** The other reader. Null when someone practises alone. */
  other: string | null;
  /** What this reader has to do now. Null while the other one is busy. */
  turn: "explain" | "answer" | null;
  /** When it last moved on. */
  at: string;
};

/**
 * This reader's relays, with the ones waiting for them first. Null without an
 * account.
 */
export const getRelays = (user: Me) => readRelays(user.id);

const readRelays = cache(
  async (me: string | null): Promise<RelayRow[] | null> => {
    const supabase = me ? await getSupabase() : null;
    if (!me || !supabase) return null;
    const { data } = await supabase
      .from("relays")
      .select(
        "id, book, chapter, chapters, creator, partner, teacher, stage, updated_at, from:profiles!relays_creator_fkey(username), to:profiles!relays_partner_fkey(username)",
      )
      .order("updated_at", { ascending: false });
    const rows = (data ?? []).map((row) => {
      const { from, to } = row as unknown as { from: Name; to: Name };
      const listener = row.teacher === row.creator ? row.partner : row.creator;
      const turn: RelayRow["turn"] =
        row.stage === "explain" && row.teacher === me
          ? "explain"
          : row.stage === "answer" && listener === me
            ? "answer"
            : null;
      return {
        id: row.id,
        book: row.book,
        chapter: row.chapter,
        chapters: row.chapters,
        stage: row.stage,
        other:
          row.creator === row.partner
            ? null
            : (row.creator === me ? to : from).username,
        turn,
        at: row.updated_at,
      };
    });
    const order = (row: RelayRow) =>
      row.turn ? 0 : row.stage === "done" ? 2 : 1;
    return rows.toSorted((a, b) => order(a) - order(b));
  },
);

/** The friends they can read with. */
export const getPartners = (user: Me) => readPartners(user.id);

const readPartners = cache(async (me: string | null) => {
  const supabase = me ? await getSupabase() : null;
  const { data } = (await supabase
    ?.from("friendships")
    .select(
      "requester, addressee, from:profiles!friendships_requester_fkey(username), to:profiles!friendships_addressee_fkey(username)",
    )
    .eq("status", "accepted")) ?? { data: null };
  type Link = { requester: string; addressee: string; from: Name; to: Name };
  return ((data ?? []) as unknown as Link[]).map((link) =>
    link.requester === me
      ? { id: link.addressee, name: link.to.username }
      : { id: link.requester, name: link.from.username },
  );
});
