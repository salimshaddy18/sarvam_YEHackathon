"use client";

import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useRef, useState } from "react";
import { Cover } from "@/components/library/Cover";
import { formatUnit } from "@/lib/i18n/format";
import {
  addDays,
  formatDay,
  formatTime,
  formatWeekday,
  longestRun,
  runUntil,
  type ReadingDay,
} from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Bookmark } from "./Bookmark";
import { DayCover, titlesOf, type HabitBook } from "./DayCover";
import { saveBookmark } from "./saveBookmark";

/** The first day of the month before or after. */
function nextMonth(month: string, by: 1 | -1) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
}

const arrow =
  "grid size-11 cursor-pointer place-items-center text-accent disabled:cursor-default disabled:text-line";

/** The book with the most time in these days. */
function companionOf(days: ReadingDay[]) {
  const totals = new Map<string, number>();
  for (const { books, seconds } of days)
    books.forEach((book, i) =>
      totals.set(book, (totals.get(book) ?? 0) + seconds[i]),
    );
  const [slug, seconds] = [...totals].reduce(
    (best, next) => (next[1] > best[1] ? next : best),
    ["", 0],
  );
  return { slug, minutes: Math.floor(seconds / 60) };
}

/**
 * A month of reading: each day you read shows the book you read, and weaves a
 * row into the bookmark beside it.
 */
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

  const dates = Array.from({ length }, (_, index) => addDays(first, index));
  const run = runUntil(today, new Set(days.map(({ day }) => day)));
  const companion = companionOf(inMonth);
  const friend = books.find(({ slug }) => slug === companion.slug);
  const longest = inMonth.reduce<ReadingDay | null>(
    (best, day) => (best && best.minutes >= day.minutes ? best : day),
    null,
  );
  const name = formatDay(first, language, { month: "long", year: "numeric" });
  const bookmark = useRef<SVGSVGElement>(null);
  const [failed, setFailed] = useState(false);
  const choose = (day: string) => setChosen(chosen === day ? null : day);

  const turn = (by: 1 | -1) => {
    setMonth(nextMonth(month, by));
    setChosen(null);
  };

  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-8 md:grid-cols-[300px_1fr]">
      <div>
        <h2 id="reading-days" className="font-serif text-section font-medium">
          {t.days}
        </h2>
        {run > 0 && (
          <p className="mt-2 font-serif text-title font-medium text-balance text-accent">
            {fill(t.run, { days: formatUnit(run, "day", language) })}
          </p>
        )}
        <p className="mt-2 text-sm text-pretty text-muted">{t.weave}</p>
        <div key={month} className="rise mt-6 flex items-start gap-6">
          <Bookmark
            ref={bookmark}
            days={inMonth}
            dates={dates}
            today={today}
            chosen={chosen}
            onChoose={choose}
            label={fill(t.bookmark, { month: name })}
            className="h-auto w-28 shrink-0 md:w-32"
          />
          {longest && (
            <dl className="grid min-w-0 gap-4 text-sm">
              <div>
                <dt className="text-muted">{t.companion}</dt>
                <dd className="mt-1">
                  {friend && (
                    <span className="mb-2 block w-16">
                      <Cover book={friend} />
                    </span>
                  )}
                  <span className="block font-medium break-words">
                    {friend?.title ?? t.goneBook}
                  </span>
                  <span className="block text-muted">
                    {formatTime(companion.minutes, language)}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t.longestDay}</dt>
                <dd className="mt-1">
                  <span className="block font-medium">
                    {formatDay(longest.day, language, {
                      day: "numeric",
                      month: "long",
                    })}
                  </span>
                  <span className="block text-muted">
                    {formatTime(longest.minutes, language)}
                  </span>
                </dd>
              </div>
            </dl>
          )}
        </div>
        {longest && (
          <>
            <button
              type="button"
              onClick={() => {
                setFailed(false);
                if (bookmark.current)
                  saveBookmark(bookmark.current, name, "BookedIn").catch(() =>
                    setFailed(true),
                  );
              }}
              className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-accent"
            >
              <Download aria-hidden size={20} strokeWidth={1.5} />
              {t.save}
            </button>
            <p
              role={failed ? "alert" : undefined}
              className={`text-sm ${failed ? "text-danger" : "text-muted"}`}
            >
              {failed ? t.saveFailed : t.saveHint}
            </p>
          </>
        )}
      </div>
      <div className="max-w-[480px] min-w-0">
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
            {name}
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
                style={
                  index === 0 ? { gridColumnStart: blanks + 1 } : undefined
                }
                className="flex aspect-2/3 min-w-0 items-end"
              >
                {read ? (
                  <button
                    type="button"
                    aria-pressed={chosen === day}
                    aria-label={`${formatDay(day, language, { day: "numeric", month: "long" })}: ${titlesOf(read.books, books)}, ${formatTime(read.minutes, language)}`}
                    onClick={() => choose(day)}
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
    </div>
  );
}
