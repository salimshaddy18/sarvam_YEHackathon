import type { RewardEmblem } from "./card";
import { runUntil, type ReadingDay } from "./habit";

// Rewards for reading many days in a row: emblems for the cover of the reader's
// own book. Nothing is stored: the days they read say what they have earned.
// Safe to use in the browser.

export const rewards: { emblem: RewardEmblem; days: number }[] = [
  { emblem: "candle", days: 3 },
  { emblem: "sun", days: 7 },
  { emblem: "butterfly", days: 14 },
  { emblem: "comet", days: 30 },
  { emblem: "crown", days: 100 },
];

export type Earned = {
  emblem: RewardEmblem;
  days: number;
  /** The day they first had enough days in a row. */
  on: string;
};

/** Once earned, a reward stays, also when the run ends. */
export function earnedRewards(days: ReadingDay[]): Earned[] {
  const read = new Set(days.map(({ day }) => day));
  const runs = [...read]
    .sort()
    .map((day) => ({ day, run: runUntil(day, read) }));
  return rewards.flatMap(({ emblem, days }) => {
    const first = runs.find(({ run }) => run >= days);
    return first ? [{ emblem, days, on: first.day }] : [];
  });
}

/** The next one to earn, and how many days that takes from here. */
export function nextReward(days: ReadingDay[], today: string) {
  const earned = earnedRewards(days).length;
  const next = rewards[earned];
  if (!next) return null;
  const run = runUntil(today, new Set(days.map(({ day }) => day)));
  return { emblem: next.emblem, left: Math.max(1, next.days - run) };
}
