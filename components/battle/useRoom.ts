"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Room } from "@/lib/battle/shared";

const every = 2000;

/** The room, kept up to date while the screen is open and visible. */
export function useRoom(first: Room) {
  const router = useRouter();
  const [room, setRoom] = useState(first);
  const [lost, setLost] = useState(false);
  const { code } = first;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let asking = false;

    const ask = async () => {
      clearTimeout(timer);
      if (stopped || asking || document.hidden) return;
      asking = true;
      try {
        const response = await fetch(`/battle/${code}/state`, {
          signal: AbortSignal.timeout(8000),
        });
        if (stopped) return;
        if (response.status === 404) return router.replace("/battle");
        if (!response.ok) throw new Error("No room state");
        const next: Room = await response.json();
        if (stopped) return;
        setRoom(next);
        setLost(false);
      } catch {
        if (!stopped) setLost(true);
      } finally {
        asking = false;
      }
      if (!stopped) timer = setTimeout(ask, every);
    };

    timer = setTimeout(ask, every);
    document.addEventListener("visibilitychange", ask);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [code, router]);

  return { room, lost };
}
