"use client";

import {
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { BookText } from "@/lib/books/text";
import { useI18n } from "@/lib/i18n/client";
import { fill, type Language } from "@/lib/i18n/languages";

/** Half the slider's handle. Its middle never reaches the ends of the line. */
const inset = 7;
const most = 40;
/** Dots closer than this part of the book are left out, so none touch. */
const apart = 0.025;

/**
 * Moves through the whole book. Small dots mark where chapters begin. They
 * grow when a mouse comes near, and the handle settles on them.
 */
export function PageSlider({
  chapters,
  language,
  pages,
  page,
  counting,
  onPick,
  children,
}: {
  chapters: BookText["chapters"];
  /** The language the book is written in. */
  language: Language;
  pages: number[];
  page: number;
  /** Still counting the pages, so there is no true number to show yet. */
  counting: boolean;
  onPick: (page: number) => void;
  /** A short note about the current chapter. Phones have no room for it. */
  children: ReactNode;
}) {
  const { messages } = useI18n();
  const [picking, setPicking] = useState<number | null>(null);
  const [pointedAt, setPointedAt] = useState<number | null>(null);
  const pressed = useRef(false);
  const track = useRef<HTMLDivElement>(null);
  const steps = Math.max(1, pages.length - 1);

  // With hundreds of chapters the dots would run together. Then mark the parts
  // of the book, or only every few chapters.
  const dots = useMemo(() => {
    const parts = chapters.filter(
      ({ part }, index) => part && part !== chapters[index - 1]?.part,
    );
    const marked =
      chapters.length <= most
        ? chapters
        : parts.length > 1
          ? parts
          : chapters.filter(
              (_, index) =>
                index % (Math.ceil(chapters.length / most / 5) * 5) === 0,
            );
    return marked.map(
      ({ start }) => pages.findIndex((first) => first >= start) + 1,
    );
  }, [chapters, pages]);

  /** The dot within a few pixels of this page, or the page itself. */
  function settle(value: number) {
    const width = (track.current?.clientWidth ?? 0) - 2 * inset;
    const near = dots.reduce((best, dot) =>
      Math.abs(dot - value) < Math.abs(best - value) ? dot : best,
    );
    return (Math.abs(near - value) / steps) * width <= 6 ? near : value;
  }

  function point(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !track.current) return;
    const box = track.current.getBoundingClientRect();
    const part = (event.clientX - box.left - inset) / (box.width - 2 * inset);
    const value = 1 + Math.round(Math.min(1, Math.max(0, part)) * steps);
    setPointedAt(settle(value));
  }

  function pick() {
    pressed.current = false;
    if (picking !== null) onPick(picking);
    setPicking(null);
  }

  const shown = picking ?? page;
  const named = picking ?? pointedAt ?? page;
  const chapter = chapters.findLast(({ start }) => start <= pages[named - 1]);
  const along = (value: number) =>
    `calc(${inset}px + (100% - ${2 * inset}px) * ${(value - 1) / steps})`;
  const place = fill(messages.book.progress, {
    page: named,
    pages: pages.length,
  });

  // Chapter starts that have room for a dot. The very first needs none.
  const drawn = dots.reduce<number[]>((kept, dot) => {
    const before = kept.at(-1) ?? 1;
    return dot - before >= apart * steps ? [...kept, dot] : kept;
  }, []);

  return (
    <div className="mx-auto max-w-[720px] px-6 pt-4 pb-2 text-sm text-muted">
      <div className="flex items-baseline justify-between gap-6">
        <p className="min-w-0 truncate">
          <span lang={language} className="font-medium text-ink">
            {[chapter?.part, chapter?.title].filter(Boolean).join(" · ")}
          </span>
          {named === page && (
            <span className="ml-3 hidden sm:inline">{children}</span>
          )}
        </p>
        <p
          aria-hidden
          className={`shrink-0 tabular-nums transition-opacity duration-(--base) ${counting ? "opacity-0" : ""}`}
        >
          {named} / {pages.length}
        </p>
      </div>
      <div ref={track} className="group relative h-11">
        <div
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-line"
        >
          <div className="h-full bg-accent" style={{ width: along(shown) }} />
        </div>
        {drawn.map((dot) => (
          <span
            key={dot}
            aria-hidden
            data-dot={dot}
            className={`absolute top-1/2 size-1 -translate-1/2 rounded-full transition-transform duration-(--base) ease-glide ${dot <= shown ? "bg-accent" : "bg-muted/60"} ${dot === named ? "scale-250" : "group-hover:scale-150"}`}
            style={{ left: along(dot) }}
          />
        ))}
        <input
          type="range"
          aria-label={messages.reader.goToPage}
          aria-valuetext={place}
          min={1}
          max={pages.length}
          value={shown}
          onChange={(event) => {
            const value = Number(event.target.value);
            setPicking(pressed.current ? settle(value) : value);
          }}
          onPointerDown={() => {
            pressed.current = true;
          }}
          onPointerMove={point}
          onPointerLeave={() => setPointedAt(null)}
          onPointerUp={pick}
          onPointerCancel={() => {
            pressed.current = false;
            setPicking(null);
          }}
          onKeyUp={pick}
          className="page-slider absolute inset-0 w-full cursor-pointer"
        />
      </div>
    </div>
  );
}
