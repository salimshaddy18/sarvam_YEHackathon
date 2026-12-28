"use client";

import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { buttonStyle } from "@/components/ui/Button";
import type { Reading as State, Room } from "@/lib/battle/shared";
import { formatUnit } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import type { Shelved } from "./ReadNext";

/** Whether the reading time is over, so that anyone can start the quiz. */
export const readingOver = (room: Room) =>
  Boolean(room.reading && room.now >= room.reading.readBy);

/** Before the quiz: the book, how long is left, and a way into it. */
export function Reading({
  room,
  reading,
  library,
  canStart,
  alone,
}: {
  room: Room;
  reading: State;
  canStart: boolean;
  /** Nobody to wait for, so there is no date to finish by. */
  alone: boolean;
  library: Shelved[];
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const book = library.find(({ slug }) => slug === reading.book);
  if (!book) return null;
  // By the server's clock, so the first screen and the next ones agree.
  const hours = Math.max(1, Math.ceil((reading.readBy - room.now) / 3_600_000));
  const time = (value: number, unit: "day" | "hour") =>
    formatUnit(value, unit, language);

  return (
    <div className="mt-8">
      <div className="flex items-center gap-6">
        <div className="w-24 shrink-0 -rotate-2 lg:w-32">
          <Cover book={book} />
        </div>
        <div className="min-w-0">
          <h2 className="font-serif text-section font-medium break-words lg:text-title">{book.title}</h2>
          <p className="text-muted">{book.author}</p>
          {!alone && (
            <p className="mt-3 font-medium text-accent">
              {readingOver(room)
                ? t.reading.over
                : fill(t.reading.left, {
                    time: hours > 24 ? time(Math.ceil(hours / 24), "day") : time(hours, "hour"),
                  })}
            </p>
          )}
          {!alone && canStart && !readingOver(room) && (
            <p className="mt-1 text-sm text-muted">{t.reading.early}</p>
          )}
        </div>
      </div>
      <Link
        href={`/read/${book.slug}`}
        transitionTypes={["forward"]}
        className={`${buttonStyle("quiet")} mt-4 w-full`}
      >
        {t.reading.read}
      </Link>
    </div>
  );
}
