"use client";

import { useLayoutEffect, useRef, useState } from "react";
import styles from "./reader.module.css";
import { anchorKey, sentences, type Anchor } from "./sample-book";

type Box = { key: string; x: number; y: number; width: number; height: number };

type Props = {
  page: number;
  paragraphs: string[];
  highlights: string[];
  /** How many comments each line has, by anchor key. */
  counts: Record<string, number>;
  /** The line highlighted just now, so only it sweeps in. */
  fresh: string | null;
  onSelect: (anchor: Anchor, quote: string) => void;
};

export function PageText({
  page,
  paragraphs,
  highlights,
  counts,
  fresh,
  onSelect,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);

  // A sentence can wrap over several lines, so measure each piece and lay a
  // coloured layer behind it. Measured again whenever the text reflows.
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => {
      const origin = element.getBoundingClientRect();
      setBoxes(
        highlights.flatMap((key) => {
          const line = element.querySelector(`[data-line="${key}"]`);
          return Array.from(line?.getClientRects() ?? [], (rect) => ({
            key,
            x: rect.left - origin.left,
            y: rect.top - origin.top,
            width: rect.width,
            height: rect.height,
          }));
        }),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [highlights, counts]);

  return (
    <div ref={root} className="relative isolate font-serif text-book">
      {boxes.map((box, index) => (
        <span
          key={`${box.key}-${index}`}
          aria-hidden
          className={`absolute -z-10 bg-highlight ${box.key === fresh ? styles.sweep : ""}`}
          style={{
            left: box.x,
            top: box.y,
            width: box.width,
            height: box.height,
          }}
        />
      ))}
      {paragraphs.map((paragraph, p) => (
        <p
          key={p}
          className={`mt-4 first:mt-0 ${page === 1 && p === 0 ? "first-letter:float-left first-letter:pr-2 first-letter:text-display" : ""}`}
        >
          {sentences(paragraph).map((sentence, s) => {
            const anchor = { page, paragraph: p, sentence: s };
            const key = anchorKey(anchor);
            const count = counts[key] ?? 0;
            const select = () => onSelect(anchor, sentence);
            return (
              <span key={key}>
                <span
                  data-line={key}
                  role="button"
                  tabIndex={0}
                  aria-haspopup="dialog"
                  onClick={select}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    select();
                  }}
                  className={`cursor-pointer ${count ? "underline decoration-accent decoration-dotted decoration-2 underline-offset-4" : ""}`}
                >
                  {sentence}
                  {highlights.includes(key) && (
                    <span className="sr-only"> (highlighted)</span>
                  )}
                </span>
                {count > 0 && (
                  <sup className="ml-1 font-sans text-sm text-accent">
                    {count}
                    <span className="sr-only">
                      {count === 1 ? " comment" : " comments"}
                    </span>
                  </sup>
                )}{" "}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}
