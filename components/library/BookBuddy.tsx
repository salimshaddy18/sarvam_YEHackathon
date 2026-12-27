"use client";

import { useEffect, useRef } from "react";
import type { Book } from "@/lib/books";
import css from "./buddy.module.css";
import { Cover } from "./Cover";

/**
 * The book as a small 3D character, bound in its own cover. It looks at the
 * pointer, waves when it arrives, and moves its mouth while it talks.
 */
export function BookBuddy({
  book,
  mood = "idle",
}: {
  book: Pick<Book, "slug" | "title" | "author" | "cover">;
  mood?: "idle" | "thinking" | "talking";
}) {
  const stage = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (
      !matchMedia("(pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let frame = 0;
    const look = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = stage.current?.getBoundingClientRect();
        if (!box) return;
        const toward = (from: number, size: number) =>
          Math.max(-1, Math.min(1, from / (size / 3))).toFixed(2);
        stage.current!.style.setProperty(
          "--look-x",
          toward(event.clientX - box.x - box.width / 2, innerWidth),
        );
        stage.current!.style.setProperty(
          "--look-y",
          toward(event.clientY - box.y - box.height / 2, innerHeight),
        );
      });
    };
    addEventListener("pointermove", look, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", look);
    };
  }, []);

  const cloth = book.cover.src
    ? { backgroundImage: `url("${book.cover.src}")` }
    : undefined;
  return (
    <span
      ref={stage}
      aria-hidden
      className={`${css.stage} block ${mood === "idle" ? "" : css[mood]}`}
    >
      <span className={`${css.hop} block`}>
        <svg viewBox="0 0 100 125" className={css.limbs}>
          <ellipse cx="51" cy="119" rx="32" ry="3.5" className="fill-ink/15" />
          <g
            className="fill-none stroke-ink"
            strokeWidth="3.5"
            strokeLinecap="round"
          >
            <path d="M42 92V113M60 92V113" />
            <path d="M24 62Q10 68 12 80" />
            <g className={css.wave}>
              <path d="M80 62Q93 58 92 42" />
              <circle cx="92" cy="39" r="4" className="fill-surface" />
            </g>
            <circle cx="12" cy="83" r="4" className="fill-surface" />
          </g>
          <path
            d="M33 117Q33 110 42 110H45V117ZM51 117Q51 110 60 110H63V117Z"
            className="fill-ink"
          />
        </svg>
        <span className={`${css.book} block`}>
          <span className={css.back} style={cloth} />
          <span className={css.spine} style={cloth} />
          <span className={css.top} />
          <span className={css.edge} style={cloth} />
          <span className={css.pages} />
          <span className={css.front}>
            <Cover
              book={{
                ...book,
                cover: { ...book.cover, width: 60, height: 88 },
              }}
            />
          </span>
          <svg viewBox="0 0 60 34" className={css.face}>
            <g className={css.lids}>
              {[19, 41].map((x) => (
                <g key={x}>
                  <circle
                    cx={x}
                    cy="12"
                    r="9.5"
                    className="fill-(--eye) stroke-(--pupil)"
                    strokeWidth="1.8"
                  />
                  <g className={css.pupil}>
                    <circle cx={x} cy="12" r="5" className="fill-(--pupil)" />
                    <circle
                      cx={x - 1.8}
                      cy="10"
                      r="1.7"
                      className="fill-(--eye)"
                    />
                  </g>
                </g>
              ))}
            </g>
            <path
              d="M22 24Q30 35 38 24Z"
              className={`${css.mouth} fill-(--pupil) stroke-(--eye)`}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </span>
    </span>
  );
}
