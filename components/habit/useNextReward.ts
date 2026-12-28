"use client";

import { formatUnit } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import type { nextReward } from "@/lib/streak";

/** "4 days to your next reward: Sun". Null when they have them all. */
export function useNextReward(next: ReturnType<typeof nextReward>) {
  const { language, messages } = useI18n();
  return (
    next &&
    fill(messages.habit.nextReward, {
      days: formatUnit(next.left, "day", language),
      reward: messages.card.emblems[next.emblem],
    })
  );
}
