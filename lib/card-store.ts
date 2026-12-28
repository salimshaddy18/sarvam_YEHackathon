import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { toCard, type Card } from "./card";
import { getMessages } from "./i18n/server";
import { oneYear } from "./progress-cookie";
import type { Me, User } from "./session";
import { getSupabase } from "./supabase/server";

/** The local test account has no row in the database, so a cookie keeps its card. */
const testCookie = "bookedin-test-card";

/** Null when the card could not be read, so nobody saves a blank one over it. */
export const readCard = (me: Me) => read(me.id);

const read = cache(async (id: string | null): Promise<Card | null> => {
  if (!id) {
    const saved = (await cookies()).get(testCookie)?.value;
    try {
      return toCard(JSON.parse(saved ?? "null"));
    } catch {
      return toCard(null);
    }
  }

  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.rpc("my_card");
  const profile = data as Record<string, unknown> | null;
  if (!profile) return null;
  return toCard({
    ...profile,
    name: profile.display_name,
    openingBook: profile.opening_book,
    belovedBook: profile.beloved_book,
    // The database starts everyone on green. Nobody has chosen that yet.
    ink: profile.card_made_at ? profile.ink : undefined,
    made: Boolean(profile.card_made_at),
  });
});

/** For screens that can do without it: a blank card when it cannot be read. */
export const getCard = async (user: Me) =>
  (await readCard(user)) ?? toCard(null);

/** Returns whether everything was saved. */
export async function setCard(user: Me, card: Card) {
  if (!user.id) {
    (await cookies()).set(testCookie, JSON.stringify(card), {
      maxAge: oneYear,
      sameSite: "lax",
      httpOnly: true,
    });
    return true;
  }

  const supabase = await getSupabase();
  if (!supabase) return false;
  const habits = await supabase.from("reading_habits").upsert({
    user_id: user.id,
    moment: card.moment,
    minutes: card.minutes,
  });
  if (habits.error) return false;
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: card.name,
      genres: card.genres,
      opening_book: card.openingBook,
      quirks: card.quirks,
      beloved_book: card.belovedBook,
      motto: card.motto,
      emblem: card.emblem,
      frame: card.frame,
      ink: card.ink,
      card_made_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  return !error;
}

/** What to call someone: the name on their card, or their username. */
export async function getName(user: User) {
  const { name } = await getCard(user);
  if (name) return name;
  return user.guest ? (await getMessages()).auth.guestName : user.username;
}
