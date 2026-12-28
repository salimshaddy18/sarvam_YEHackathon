"use client";

import Link from "next/link";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatUnit } from "@/lib/i18n/format";
import {
  addDays,
  formatDay,
  formatTime,
  formatWeekday,
  runUntil,
  type ReadingDay,
} from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { nextReward } from "@/lib/streak";
import { useNextReward } from "./useNextReward";
import { DayCover, titlesOf, type HabitBook } from "./DayCover";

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
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(today, index - 6);
    return { day, read: days.find((each) => each.day === day) };
  });
  const next = useNextReward(nextReward(days, today));
  const minutes = week[6].read?.minutes ?? 0;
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

      <ol className="grid grid-cols-7">
        {week.map(({ day, read }) => (
          <li key={day} className="flex min-w-0 flex-col justify-end">
            <span className="sr-only">
              {formatDay(day, language, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              :{" "}
              {read
                ? `${titlesOf(read.books, books)}, ${formatTime(read.minutes, language)}`
                : t.noReading}
            </span>
            <span
              aria-hidden
              className="flex items-end justify-center px-1 sm:px-2"
            >
              <span className="block w-full max-w-20">
                {read ? (
                  <DayCover slugs={read.books} books={books} />
                ) : day === today ? (
                  // The place where today's book will stand.
                  <span className="block aspect-2/3 rounded-cover border border-dashed border-accent" />
                ) : null}
              </span>
            </span>
            {/* The board they stand on, in one piece under all seven. */}
            <span
              aria-hidden
              className="h-2 border-t border-muted/40 bg-line"
            />
            <span
              aria-hidden
              className={`mt-2 truncate text-center text-sm ${day === today ? "font-medium text-accent" : "text-muted"}`}
            >
              {formatWeekday(day, language)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
