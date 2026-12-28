"use client";

import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { buttonStyle } from "@/components/ui/Button";
import type { Reading as State, Room } from "@/lib/battle/shared";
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
}: {
  room: Room;
  reading: State;
  canStart: boolean;
  library: Shelved[];
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const book = library.find(({ slug }) => slug === reading.book);
  if (!book) return null;
  // By the server's clock, so the first screen and the next ones agree.
  const hours = Math.max(1, Math.ceil((reading.readBy - room.now) / 3_600_000));
  const time = (value: number, unit: "day" | "hour") =>
    new Intl.NumberFormat(`${language}-u-nu-latn`, { style: "unit", unit, unitDisplay: "long" }).format(value);

  return (
    <div className="text-center">
      <p className="text-sm text-muted">{t.games.book.name}</p>
      <h1 className="mt-1 font-serif text-title font-medium text-balance break-words">{book.title}</h1>
      <p className="text-muted">{book.author}</p>
      <div className="mx-auto mt-6 w-36 -rotate-2 lg:w-44">
        <Cover book={book} />
      </div>
      <p className="mt-6 font-serif text-section font-medium text-balance">
        {readingOver(room)
          ? t.reading.over
          : fill(t.reading.left, {
              time: hours > 24 ? time(Math.ceil(hours / 24), "day") : time(hours, "hour"),
            })}
      </p>
      {canStart && !readingOver(room) && (
        <p className="mx-auto mt-1 max-w-[40ch] text-sm text-balance text-muted">{t.reading.early}</p>
      )}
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
