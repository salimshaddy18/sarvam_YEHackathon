"use client";

import { useCallback, useEffect, useRef } from "react";

const tick = 5;
/** Sent this often, so little is lost if the phone dies. */
const sendEvery = 30;
/** A long page can take a while. After this, they have put the book down. */
const stillReading = 3 * 60_000;

/**
 * Counts the time someone really reads: the book is on screen, and they turned
 * a page or touched something not long ago. Returns a way to send the rest.
 */
export function useReadingTime(slug: string, counts: boolean) {
  const seconds = useRef(0);

  const send = useCallback(async () => {
    const amount = Math.min(120, seconds.current);
    if (amount < 1) return;
    seconds.current = 0;
    try {
      await fetch("/api/reading-time", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, seconds: amount }),
      });
    } catch {
      // Offline. Try again with the next lot.
      seconds.current += amount;
    }
  }, [slug]);

  useEffect(() => {
    if (!counts) return;
    let active = Date.now();
    const touch = () => {
      active = Date.now();
    };
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - active > stillReading) return;
      seconds.current += tick;
      if (seconds.current >= sendEvery) send();
    }, tick * 1000);
    const leaving = () => {
      if (document.visibilityState === "hidden") send();
      else touch();
    };
    const events = ["pointerdown", "pointermove", "keydown", "wheel"] as const;
    for (const name of events)
      window.addEventListener(name, touch, { passive: true });
    document.addEventListener("visibilitychange", leaving);
    return () => {
      clearInterval(timer);
      for (const name of events) window.removeEventListener(name, touch);
      document.removeEventListener("visibilitychange", leaving);
    };
  }, [counts, send]);

  return send;
}
