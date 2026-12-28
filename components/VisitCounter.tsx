"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Tells our server that a page was opened. The browser is only a random number. */
export function VisitCounter() {
  const path = usePathname();

  useEffect(() => {
    // Our own work on this computer is not a visit.
    if (location.hostname === "localhost" || navigator.webdriver) return;
    try {
      const visitor = localStorage.getItem("visitor") ?? crypto.randomUUID();
      localStorage.setItem("visitor", visitor);
      navigator.sendBeacon("/api/visit", visitor);
    } catch {
      // The browser keeps nothing for us, so this visit goes uncounted.
    }
  }, [path]);

  return null;
}
