"use client";

import { useEffect, useState } from "react";
import type { Crew, Emote } from "@/lib/battle/shared";
import { chirp } from "./sound";

/**
 * Characters that act when someone taps them, one at a time. Give an EmoteArt
 * the `live` and `key` of its id: a new key starts the movement again.
 */
export function useAct() {
  const [act, setAct] = useState({ id: "", turn: 0 });
  useEffect(() => {
    if (!act.id) return;
    const timer = setTimeout(() => setAct({ id: "", turn: act.turn }), 2700);
    return () => clearTimeout(timer);
  }, [act]);
  return {
    acting: act.id,
    perform: (id: string, kind: Emote | Crew) => {
      setAct(({ turn }) => ({ id, turn: turn + 1 }));
      chirp(kind);
    },
    as: (id: string) => ({ live: act.id === id, key: act.id === id ? act.turn : 0 }),
  };
}
