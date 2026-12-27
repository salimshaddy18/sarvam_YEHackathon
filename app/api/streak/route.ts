import { getCard, getName } from "@/lib/card-store";
import { runUntil, today } from "@/lib/habit";
import { getReadingDays } from "@/lib/habit-store";
import { getUser } from "@/lib/session";
import { earnedRewards, nextReward } from "@/lib/streak";

/** The run of reading days, once today is read. Null before that. */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const day = today();
  const days = await getReadingDays(user);
  if (!days?.some((read) => read.day === day)) return Response.json(null);
  const [card, name] = await Promise.all([getCard(user), getName(user)]);
  return Response.json({
    day,
    run: runUntil(day, new Set(days.map((read) => read.day))),
    earned: earnedRewards(days),
    next: nextReward(days, day),
    card,
    name,
  } satisfies Streak);
}

export type Streak = {
  day: string;
  run: number;
  earned: ReturnType<typeof earnedRewards>;
  next: ReturnType<typeof nextReward>;
  card: Awaited<ReturnType<typeof getCard>>;
  name: string;
};
