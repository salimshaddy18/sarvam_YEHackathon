"use client";

import { useEffect, useRef, useState } from "react";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";

/** A number that counts to its new value once, each time it changes. */
export function CountUp({ to, signed }: { to: number; signed?: boolean }) {
  const { language } = useI18n();
  const [shown, setShown] = useState(0);
  const at = useRef(0);
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = at.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = still ? 1 : Math.min(1, Math.max(0, now - began) / 720);
      at.current = Math.round(from + (to - from) * part);
      setShown(at.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return signed ? signedPoints(shown, language) : shown;
}

/** "+14" or "−5". */
export const signedPoints = (points: number, language: string) =>
  new Intl.NumberFormat(localeOf(language), {
    signDisplay: "exceptZero",
  })
    .format(points)
    .replace("-", "−");

/** "120 points", counting up. */
export function Points({ value }: { value: number }) {
  const [before, after] = useI18n().messages.battle.points.split("{points}");
  return (
    <span className="tabular-nums">
      {before}
      <CountUp to={value} />
      {after}
    </span>
  );
}
