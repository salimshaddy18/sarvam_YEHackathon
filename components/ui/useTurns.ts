"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const every = 30_000;
const changed = "bookedin:turn";

/** Say that a turn was just taken, so the dot need not wait. */
export function turnTaken() {
  window.dispatchEvent(new Event(changed));
}

/**
 * Whether a friend is waiting for this reader. Looks on every new screen, when
 * the app comes back into view, and now and then while it is open.
 */
export function useTurns() {
  const path = usePathname();
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    let last = 0;
    let gone = false;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      const mine = ++last;
      try {
        const response = await fetch("/api/turns", { cache: "no-store" });
        if (!response.ok) return;
        const { turns } = await response.json();
        if (!gone && mine === last) setWaiting(turns > 0);
      } catch {
        // Offline. The dot stays as it was until the next look.
      }
    };
    look();
    const timer = setInterval(look, every);
    document.addEventListener("visibilitychange", look);
    window.addEventListener(changed, look);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener(changed, look);
    };
  }, [path]);

  return waiting;
}
