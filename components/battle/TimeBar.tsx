"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { useI18n } from "@/lib/i18n/client";
import css from "./fun.module.css";
import { play } from "./sound";

/** Milliseconds until a moment on the server's clock. Never below zero. */
export function useTimeLeft(until: number, offset: number) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, until - Date.now() - offset));
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 100);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [until, offset]);
  return left;
}

/** When it gets tense, in milliseconds. */
export const lastSeconds = 5000;

/** The time that is left, on a board of its own. */
export const Clock = (props: ComponentProps<typeof TimeBar>) => (
  <div className="mx-auto mt-2 max-w-[640px] rounded-control border-2 border-ink bg-surface px-3 *:mt-0">
    <TimeBar {...props} />
  </div>
);

/** The time left to answer. The last five seconds tick and tremble. */
export function TimeBar({
  left,
  seconds,
  done = false,
}: {
  left: number | null;
  seconds: number;
  /** They answered already, so the time did not run out on them. */
  done?: boolean;
}) {
  const t = useI18n().messages.battle;
  const count = left === null ? "" : Math.ceil(left / 1000);
  const last = left !== null && left <= lastSeconds;
  useEffect(() => {
    if (last && Number(count) > 0) play("tick");
  }, [last, count]);

  return (
    <div className="mt-4 flex items-center gap-4">
      <div
        aria-hidden
        key={last ? count : ""}
        className={`h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-line ${last && left ? css.shake : ""}`}
      >
        <div
          className="h-full origin-left bg-accent"
          style={{ transform: `scaleX(${Math.min(1, (left ?? 0) / (seconds * 1000))})` }}
        />
      </div>
      <p
        role="timer"
        className="min-w-8 shrink-0 text-right font-serif text-section font-medium tabular-nums lg:text-title"
      >
        <span
          key={last ? count : ""}
          className={`inline-block ${last ? css.stamp : ""}`}
        >
          {left === 0 && !done ? t.timeUp : count}
        </span>
      </p>
    </div>
  );
}
