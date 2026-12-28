"use client";

import { useRef } from "react";
import type { Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import daylight from "./daylight.module.css";
import { EmoteArt } from "./Emote";
import { useOutcome } from "./Finale";
import { PictureSheet } from "./PictureSheet";
import { drawResult } from "./resultPicture";

/** A picture of how you did, to send to friends or post. */
export function ShareResult({ room }: { room: Room }) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const { mine, winners, beat } = useOutcome(room);
  const art = useRef<HTMLSpanElement>(null);

  const me = room.players.find((player) => player.me);
  if (!me) return null;

  const game = t.games[room.game].name;
  const words = { game, points: me.score };
  const tie = mine && winners.length > 1;
  // In Topic Battle, the answer that earned the most. After a story, its review.
  const best = room.party?.rounds
    .flatMap((round) => round.says.filter((say) => say.by === me.id && say.text))
    .toSorted((a, b) => b.total - a.total)[0];

  const { title, review } = room.story ?? {};
  const quote = best?.text ?? review?.[language] ?? review?.en ?? "";

  const draw = () =>
    drawResult({
      art: art.current!.querySelector("svg")!,
      game,
      headline: tie ? t.draw : mine ? t.iWon : "",
      points: me.score,
      unit: t.points,
      badge: beat ? t.newBest : "",
      topic: best?.topic[language] ?? title?.[language] ?? title?.en ?? "",
      quote: quote.length > 180 ? `${quote.slice(0, 180).replace(/\s+\S*$/, "")}…` : quote,
      dare: t.dare,
      site: location.host,
    });

  return (
    <>
      <span ref={art} className={`${daylight.day} sr-only`}>
        <EmoteArt kind={mine || beat ? "trophy" : "mug"} />
      </span>
      <PictureSheet title={t.shareTitle} alt={fill(t.pictureOf, words)} text={fill(t.shareText, words)} draw={draw} />
    </>
  );
}
