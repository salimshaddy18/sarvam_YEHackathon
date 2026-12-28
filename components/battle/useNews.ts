"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "@/components/reading/db";
import type { Game } from "@/lib/battle/shared";

/** A friend who wants to play, if there is a room, or to be friends. */
export type News = {
  /** Who asks. */
  id: string;
  name: string;
  username: string;
  at: string;
  code?: string;
  game?: Game;
};

/** Heard on the window whenever something about friends may have changed. */
export const newsEvent = "bookedin:news";

/**
 * What friends are asking this person, the moment they ask. The database knocks
 * on a private channel, and we look what is new. Without the channel we look
 * every few seconds.
 */
export function useNews(user: string) {
  const [news, setNews] = useState<News[]>([]);
  const lookNow = useRef<() => void>(() => {});

  useEffect(() => {
    const supabase = db();
    if (!supabase || !user) return;
    let gone = false;
    let live = false;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    const look = async () => {
      clearTimeout(timer);
      const mine = ++last;
      if (!document.hidden) {
        const { data, error } = await supabase.rpc("my_news");
        if (gone || mine !== last) return;
        // Its database file has not run yet, so there is nothing to look for.
        if (error?.code === "PGRST202") return;
        if (!error) setNews(data as News[]);
        window.dispatchEvent(new Event(newsEvent));
      }
      timer = setTimeout(look, live ? 60_000 : 6000);
    };

    lookNow.current = look;
    look();
    document.addEventListener("visibilitychange", look);
    supabase.realtime.setAuth().then(() => {
      if (gone) return;
      channel = supabase
        .channel(`person:${user}`, { config: { private: true } })
        .on("broadcast", { event: "news" }, look)
        .subscribe((status) => {
          live = status === "SUBSCRIBED";
          // Something may have happened while we were not listening.
          if (live) look();
        });
    });
    return () => {
      gone = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
      if (channel) supabase.removeChannel(channel);
    };
  }, [user]);

  return { news, look: useCallback(() => {
    lookNow.current();
  }, []) };
}
