import type { HabitBook } from "@/components/habit/DayCover";
import { getShelfBooks } from "@/components/profile/authors";
import { getCard, getName } from "@/lib/card-store";
import { addDays, runUntil, today, type ReadingDay } from "@/lib/habit";
import { getReadingDays } from "@/lib/habit-store";
import { getUser } from "@/lib/session";
import { earnedRewards, nextReward } from "@/lib/streak";

/** The run of reading days, and the week behind it. Null if they never read. */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const day = today();
  const days = await getReadingDays(user);
  if (!days?.length) return Response.json(null);
  const [card, name, shelf] = await Promise.all([
    getCard(user),
    getName(user),
    getShelfBooks(),
  ]);
  const week = days.filter((read) => read.day > addDays(day, -7));
  const last = days[0].books[0];
  const shown = new Set([last, ...week.flatMap(({ books }) => books)]);
  return Response.json({
    day,
    week,
    books: shelf
      .filter(({ slug }) => shown.has(slug))
      .map(({ slug, title, author, cover }) => ({
        slug,
        title,
        author,
        cover,
      })),
    last,
    run: runUntil(day, new Set(days.map((read) => read.day))),
    earned: earnedRewards(days),
    next: nextReward(days, day),
    card,
    name,
  } satisfies Streak);
}

export type Streak = {
  day: string;
  /** The days they read out of the last seven. */
  week: ReadingDay[];
  books: HabitBook[];
  /** The book they read last. */
  last: string;
  run: number;
  earned: ReturnType<typeof earnedRewards>;
  next: ReturnType<typeof nextReward>;
  card: Awaited<ReturnType<typeof getCard>>;
  name: string;
};
