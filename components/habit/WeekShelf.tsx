"use client";

import Link from "next/link";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatUnit } from "@/lib/i18n/format";
import { formatTime, runUntil, type ReadingDay } from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { nextReward } from "@/lib/streak";
import { useNextReward } from "./useNextReward";
import type { HabitBook } from "./DayCover";
import { WeekRow } from "./WeekRow";

export type Habit = {
  days: ReadingDay[];
  today: string;
  /** The minutes a day they chose for their reader's book, if they did. */
  goal: number | null;
};

/** The last seven days on a small shelf. The book you read stands on its day. */
export function WeekShelf({
  days,
  today,
  goal,
  books,
}: Habit & { books: HabitBook[] }) {
  const { language, messages } = useI18n();
  const t = messages.habit;
  const run = runUntil(today, new Set(days.map(({ day }) => day)));
  const next = useNextReward(nextReward(days, today));
  const minutes = days.find(({ day }) => day === today)?.minutes ?? 0;
  const progress =
    goal && minutes < goal
      ? fill(t.towardsGoal, { done: minutes, goal })
      : goal
        ? t.goalReached
        : minutes > 0
          ? fill(t.today, { time: formatTime(minutes, language) })
          : null;

  return (
    <section
      aria-labelledby="week"
      className="grid scroll-mt-8 gap-x-16 gap-y-6 lg:grid-cols-[300px_1fr] lg:items-end"
    >
      <div>
        <h2 id="week" className="font-serif text-section font-medium">
          {t.week}
        </h2>
        {run > 0 ? (
          <>
            <p className="mt-2 font-serif text-title font-medium text-accent">
              {fill(t.run, { days: formatUnit(run, "day", language) })}
            </p>
            <p className="mt-1 text-sm text-muted">{t.dayOff}</p>
          </>
        ) : (
          <p className="mt-2 text-muted">{t.start}</p>
        )}
        {next && <p className="mt-1 text-sm text-muted">{next}</p>}
        {progress && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium">{progress}</p>
            {goal && (
              <ProgressBar
                value={Math.min(1, minutes / goal)}
                label={progress}
              />
            )}
          </div>
        )}
        <Link
          href="/profile?tab=reading"
          className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent"
        >
          {t.seeAll}
        </Link>
      </div>

      <WeekRow days={days} today={today} books={books} />
    </section>
  );
}
