import "server-only";
import { cache } from "react";
import type { User } from "@/lib/session";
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
export const getRelays = cache(
  async (user: User): Promise<RelayRow[] | null> => {
    const me = user.id;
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
