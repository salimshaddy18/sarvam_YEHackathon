"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "@/components/reading/db";
import type { Room } from "@/lib/battle/shared";

/**
 * The room, kept up to date while the screen is open and visible. `offset` is
 * how far this device's clock is behind the server's, in milliseconds.
 */
export function useRoom(first: Room) {
  const router = useRouter();
  const [{ room, offset }, setNow] = useState({ room: first, offset: 0 });
  const [lost, setLost] = useState(false);
  const askNow = useRef<() => void>(() => {});
  const { code } = first;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let asking = false;
    let again = false;

    const ask = async () => {
      clearTimeout(timer);
      if (stopped || document.hidden) return;
      if (asking) {
        again = true;
        return;
      }
      asking = true;
      let wait = 2000;
      try {
        const response = await fetch(`/battle/${code}/state`, {
          signal: AbortSignal.timeout(8000),
        });
        if (stopped) return;
        if (response.status === 404) return router.replace("/battle");
        if (!response.ok) throw new Error("No room state");
        const next: Room = await response.json();
        if (stopped) return;
        setNow({ room: next, offset: next.now - Date.now() });
        setLost(false);
        // Ask right when the next round starts, so nobody sees it late.
        const game = next.status === "playing" && (next.round ?? next.party ?? next.story ?? next.guess ?? next.quiz);
        if (game)
          wait = Math.min(
            1000,
            // While the AI scores, the time is already up.
            game.changesAt > next.now ? game.changesAt - next.now + 20 : 1000,
          );
      } catch {
        if (!stopped) setLost(true);
      } finally {
        asking = false;
      }
      if (stopped) return;
      timer = setTimeout(ask, again ? 0 : wait);
      again = false;
    };

    // Behind another tab nothing is fetched, but the room must not count as empty.
    const beat = setInterval(() => {
      if (document.hidden) db()?.rpc("keep_room", { p_code: code }).then(() => {});
    }, 60_000);

    askNow.current = ask;
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(beat);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [code, router]);

  /** Fetches the room at once, after something changed. */
  const refresh = useCallback(() => {
    askNow.current();
  }, []);
  return { room, offset, lost, refresh };
}
