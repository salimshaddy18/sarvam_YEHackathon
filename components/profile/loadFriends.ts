import { db } from "@/components/reading/db";
import { toCard, type Card } from "@/lib/card";

export type Friend = {
  id: string;
  name: string;
  username: string;
  /** The cover they designed. Missing for the samples. */
  card?: Card;
  state: "friend" | "asked" | "asking";
};

/** Friends and requests. Null when they did not load. */
export async function loadFriends(): Promise<
  (Friend & { card: Card })[] | null
> {
  const result = await db()?.rpc("my_friends");
  type Row = Omit<Friend, "name" | "card"> & {
    display_name: string;
    ink: string;
    card_made_at: string | null;
  };
  const rows = (result?.data ?? null) as Row[] | null;
  return (
    rows?.map((row) => ({
      id: row.id,
      name: row.display_name,
      username: row.username,
      state: row.state,
      // The database starts everyone on green. Nobody has chosen that yet.
      card: toCard({ ...row, ink: row.card_made_at ? row.ink : undefined }),
    })) ?? null
  );
}
