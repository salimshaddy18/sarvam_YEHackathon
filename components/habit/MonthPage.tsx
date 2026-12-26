"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { formatUnit } from "@/lib/card";
import {
  addDays,
  formatDay,
  formatTime,
  formatWeekday,
  longestRun,
  type ReadingDay,
} from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { DayCover, titlesOf, type HabitBook } from "./DayCover";

/** The first day of the month before or after. */
function nextMonth(month: string, by: 1 | -1) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
}

const arrow =
  "grid size-11 cursor-pointer place-items-center text-accent disabled:cursor-default disabled:text-line";

/** A month of reading: each day you read shows the book you read. */
export function MonthPage({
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
  const [month, setMonth] = useState(today.slice(0, 7));
  const [chosen, setChosen] = useState<string | null>(null);

  const first = `${month}-01`;
  const inMonth = days.filter(({ day }) => day.startsWith(month));
  const minutes = inMonth.reduce((sum, day) => sum + day.minutes, 0);
  const length = Number(addDays(`${nextMonth(month, 1)}-01`, -1).slice(8));
  // Weeks start on Monday.
  const blanks = (new Date(first).getUTCDay() + 6) % 7;
  const oldest = days.at(-1)?.day.slice(0, 7) ?? month;
  const detail = inMonth.find(({ day }) => day === chosen);

  const turn = (by: 1 | -1) => {
    setMonth(nextMonth(month, by));
    setChosen(null);
  };

  return (
    <div className="max-w-[480px]">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label={t.monthBefore}
          disabled={month <= oldest}
          onClick={() => turn(-1)}
          className={arrow}
        >
          <ChevronLeft aria-hidden size={20} strokeWidth={1.5} />
        </button>
        <h3 aria-live="polite" className="font-serif text-book font-medium">
          {formatDay(first, language, { month: "long", year: "numeric" })}
        </h3>
        <button
          type="button"
          aria-label={t.monthAfter}
          disabled={month >= today.slice(0, 7)}
          onClick={() => turn(1)}
          className={arrow}
        >
          <ChevronRight aria-hidden size={20} strokeWidth={1.5} />
        </button>
      </div>

      <div
        aria-hidden
        className="mt-2 grid grid-cols-7 gap-1 text-center text-sm text-muted sm:gap-2"
      >
        {/* 1 January 2024 was a Monday. */}
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index} className="truncate">
            {formatWeekday(addDays("2024-01-01", index), language)}
          </span>
        ))}
      </div>
      <ol key={month} className="rise mt-2 grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length }, (_, index) => {
          const day = addDays(first, index);
          const read = inMonth.find((each) => each.day === day);
          return (
            <li
              key={day}
              style={index === 0 ? { gridColumnStart: blanks + 1 } : undefined}
              className="flex aspect-2/3 min-w-0 items-end"
            >
              {read ? (
                <button
                  type="button"
                  aria-pressed={chosen === day}
                  aria-label={`${formatDay(day, language, { day: "numeric", month: "long" })}: ${titlesOf(read.books, books)}, ${formatTime(read.minutes, language)}`}
                  onClick={() => setChosen(chosen === day ? null : day)}
                  className="w-full cursor-pointer rounded-cover outline-offset-2 transition-transform duration-(--base) ease-glide hover:-translate-y-1 active:scale-[0.98] aria-pressed:outline-2 aria-pressed:outline-accent"
                >
                  <DayCover slugs={read.books} books={books} />
                </button>
              ) : (
                <span
                  className={`grid size-full place-items-center rounded-cover text-sm ${day === today ? "border border-dashed border-accent font-medium text-accent" : day > today ? "text-muted/60" : "text-muted"}`}
                >
                  {index + 1}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {/* Always there, so nothing below moves when a day is tapped. */}
      <p role="status" className="mt-4 min-h-12">
        {detail ? (
          <>
            <span className="font-medium">
              {titlesOf(detail.books, books) || t.goneBook}
            </span>
            <span className="block text-sm text-muted">
              {formatDay(detail.day, language, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}{" "}
              · {formatTime(detail.minutes, language)}
            </span>
          </>
        ) : inMonth.length > 0 ? (
          <>
            <span className="font-medium">
              {fill(t.monthTotal, {
                days: formatUnit(inMonth.length, "day", language),
                time: formatTime(minutes, language),
              })}
            </span>
            <span className="block text-sm text-muted">
              {fill(t.longest, {
                days: formatUnit(longestRun(days), "day", language),
              })}
            </span>
          </>
        ) : (
          <span className="text-muted">{t.start}</span>
        )}
      </p>
    </div>
  );
}
