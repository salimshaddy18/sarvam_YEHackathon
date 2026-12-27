"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BookText, Paragraph } from "@/lib/books/text";
import type { Language } from "@/lib/i18n/languages";
import { ChapterPane, type LineMarks } from "./ChapterPane";
import { measureSides, type Sides } from "./sides";

const noMarks: LineMarks = {
  highlights: new Set(),
  commented: new Set(),
  fresh: [],
  held: null,
};
/** Letters laid out in one go. Small enough not to disturb a turning page. */
const portion = 24_000;

const lengthOf = (paragraph: Paragraph) =>
  typeof paragraph === "string" ? paragraph.length : paragraph.heading.length;

/**
 * Lays out the whole book out of sight, a few chapters at a time, to learn how
 * many pages it fills at this size. Only then can every page have its true
 * number. Give it a new key when the size of the page or the letters changes.
 */
export function PageCounter({
  paragraphs,
  chapters,
  language,
  onCounted,
}: {
  paragraphs: Paragraph[];
  chapters: BookText["chapters"];
  language: Language;
  onCounted: (sides: Sides[]) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const counted = useRef<Sides[]>([]);
  const [from, setFrom] = useState<number | null>(null);

  // Wait for the letters, and for a window that is still being resized.
  useEffect(() => {
    let gone = false;
    const timer = setTimeout(() => {
      document.fonts.ready.then(() => {
        if (!gone) setFrom(0);
      });
    }, 200);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, []);

  const shown: number[] = [];
  if (from !== null)
    for (
      let index = from, letters = 0;
      index < chapters.length && letters < portion;
      index++
    ) {
      shown.push(index);
      letters += textOf(index).reduce((sum, p) => sum + lengthOf(p), 0);
    }

  function textOf(index: number) {
    return paragraphs.slice(chapters[index].start, chapters[index + 1]?.start);
  }

  useLayoutEffect(() => {
    if (from === null || !box.current) return;
    const width = box.current.clientWidth;
    let next = from;
    for (const pane of box.current.children)
      counted.current[next++] = measureSides(
        pane.firstElementChild as HTMLElement,
        width,
      );
    if (next >= chapters.length) {
      onCounted(counted.current);
      return;
    }
    if (typeof requestIdleCallback === "undefined") {
      const timer = setTimeout(() => setFrom(next), 30);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(() => setFrom(next), { timeout: 500 });
    return () => cancelIdleCallback(idle);
    // Each portion is measured once. A new key starts again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  return (
    <div
      ref={box}
      aria-hidden
      inert
      className="pointer-events-none invisible absolute inset-0 overflow-clip"
    >
      {shown.map((index) => (
        <div key={index} className="absolute inset-0">
          <ChapterPane
            chapter={{
              index,
              start: chapters[index].start,
              paragraphs: textOf(index),
            }}
            info={chapters[index]}
            language={language}
            marks={noMarks}
          />
        </div>
      ))}
    </div>
  );
}
