"use client";

import {
  addDays,
  formatDay,
  formatTime,
  formatWeekday,
  type ReadingDay,
} from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { DayCover, titlesOf, type HabitBook } from "./DayCover";

/** The last seven days on one board, each with the book of that day. */
export function WeekRow({
  days,
  today,
  books,
}: {
  days: ReadingDay[];
  today: string;
  books: HabitBook[];
}) {
  const { language, messages } = useI18n();
  const t = messages.habit;
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(today, index - 6);
    return { day, read: days.find((each) => each.day === day) };
  });
  return (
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
          <span aria-hidden className="h-2 border-t border-muted/40 bg-line" />
          <span
            aria-hidden
            className={`mt-2 truncate text-center text-sm ${day === today ? "font-medium text-accent" : "text-muted"}`}
          >
            {formatWeekday(day, language)}
          </span>
        </li>
      ))}
    </ol>
  );
}
