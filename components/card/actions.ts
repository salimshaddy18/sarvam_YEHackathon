"use server";

import { revalidatePath } from "next/cache";
import { rewardEmblems, toCard, type Emblem } from "@/lib/card";
import { readCard, setCard } from "@/lib/card-store";
import { getReadingDays } from "@/lib/habit-store";
import { getUser, type User } from "@/lib/session";
import { earnedRewards } from "@/lib/streak";

/** Streak rewards are only for those who read the days for them. */
async function mayWear(user: User, emblem: Emblem) {
  if (!rewardEmblems.some((reward) => reward === emblem)) return true;
  const days = (await getReadingDays(user)) ?? [];
  return earnedRewards(days).some((reward) => reward.emblem === emblem);
}

/** Saves the card and refreshes every screen that uses it. */
export async function saveCard(card: unknown) {
  const user = await getUser();
  if (!user) return false;
  const next = toCard(card);
  if (!(await mayWear(user, next.emblem))) return false;
  const saved = await setCard(user, { ...next, made: true });
  if (saved) revalidatePath("/", "layout");
  return saved;
}

/** Changes only the emblem of a book they have already made. */
export async function wearEmblem(emblem: unknown) {
  const user = await getUser();
  const card = user && (await readCard(user));
  if (!card?.made) return false;
  return saveCard({ ...card, emblem });
}
