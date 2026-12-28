import type { Metadata } from "next";
import { CardMaker } from "@/components/card/CardMaker";
import { PageTransition } from "@/components/ui/PageTransition";
import { getBooks } from "@/lib/books";
import { readCard } from "@/lib/card-store";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { toReturn } from "@/lib/return-to";
import { requireMe, requireUser } from "@/lib/session";
import { getReadingDays } from "@/lib/habit-store";
import { earnedRewards } from "@/lib/streak";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).card.title} · BookedIn` };
}

/** Where new readers make their card, and others change it. */
export default async function WelcomePage({
  searchParams,
}: PageProps<"/welcome">) {
  const { next } = await searchParams;
  const me = await requireMe();
  const [user, card, messages, days] = await Promise.all([
    requireUser(),
    readCard(me),
    getMessages(),
    getReadingDays(me),
  ]);
  if (!card) throw new Error("The card could not be read.");
  const books = getBooks(await getLanguage(), messages);
  return (
    <PageTransition>
      <CardMaker
        first={card}
        next={toReturn(typeof next === "string" ? next : null)}
        rewards={earnedRewards(days ?? []).map(({ emblem }) => emblem)}
        fallbackName={user.guest ? messages.auth.guestName : user.username}
        books={books.map(({ slug, title, author, opening, cover, genres, minutes }) => ({
          slug,
          title,
          author,
          opening,
          cover,
          genres,
          minutes,
        }))}
      />
    </PageTransition>
  );
}
