"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Looks for the other reader's turn every few seconds. */
export function Waiting() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 8000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
