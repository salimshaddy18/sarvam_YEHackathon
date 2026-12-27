"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { turnTaken } from "@/components/ui/useTurns";

/** Looks for the other reader's turn every few seconds. */
export function Waiting() {
  const router = useRouter();
  // This shows right after their own turn, so the dot in the menu can go.
  useEffect(turnTaken, []);
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 8000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
