"use client";

import { Crown } from "lucide-react";
import { useEffect } from "react";
import { playerName, type Room } from "@/lib/battle/shared";
import { giveTitles } from "@/lib/battle/titles";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { clothOf } from "./ClothBook";
import { EmoteArt, Lettering, Scraps } from "./Emote";
import css from "./fun.module.css";
import { Points } from "./Points";
import { play } from "./sound";

const heights = ["h-32", "h-24", "h-16"];
const spots = ["order-2", "order-1", "order-3"];

/** Who won, on a podium of books, once all five rounds are over. */
export function Winner({ room }: { room: Room }) {
  const { battle: t, auth } = useI18n().messages;
  useEffect(() => play("end"), []);
  const alone = room.players.length < 2;
  const titles = giveTitles(room.players);
  const ranked = room.players
    .map((player, seat) => ({
      ...player,
      seat,
      name: playerName(player, auth.guestName),
      // Players with the same points share a place.
      place: room.players.filter((other) => other.score > player.score).length,
    }))
    .toSorted((a, b) => a.place - b.place);
  const top = ranked[0].score;
  const winners = ranked.filter((player) => player.place === 0);

  return (
    <div className="relative text-center">
      {top > 0 && (
        <div className="absolute inset-x-0 top-24">
          <Scraps count={36} far={200} />
        </div>
      )}
      <EmoteArt
        kind={top === 0 ? "cry" : alone || winners.some((p) => p.me) ? "laugh" : "clap"}
        live
        className="mb-2 size-24 lg:size-32"
      />
      <p className="text-sm text-muted">{t.gameOver}</p>
      <h1 className="mt-2 font-serif text-title font-medium text-balance break-words">
        {alone ? (
          <Points value={top} />
        ) : (
          <Lettering
            text={
              top === 0
                ? t.nobodyWon
                : winners.length > 1
                  ? t.draw
                  : winners[0].me
                    ? t.youWon
                    : fill(t.won, { name: winners[0].name })
            }
          />
        )}
      </h1>
      {room.best ? (
        <p className="mt-2">
          {room.best.fresh ? (
            <span className="bg-highlight px-2 font-medium text-ink">
              {t.newBest}
            </span>
          ) : (
            <span className="text-muted">
              {fill(t.bestSoFar, { points: room.best.score })}
            </span>
          )}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">{t.saveBest}</p>
      )}
      {top > 0 && !alone && (
        <ol className="mt-8 flex items-end justify-center gap-2">
          {ranked.slice(0, 3).map((player, index) => (
            <li
              key={player.id}
              className={`flex w-28 min-w-0 flex-col items-center ${spots[index]}`}
            >
              {player.place === 0 && (
                <Crown
                  aria-hidden
                  size={24}
                  strokeWidth={1.5}
                  className={`fill-highlight text-ink ${css.stamp}`}
                />
              )}
              <Avatar seat={player.seat} />
              <span className="mt-2 line-clamp-2 max-w-full break-words">
                {player.me ? t.you : player.name}
              </span>
              <span className="text-sm text-muted">
                <Points value={player.score} />
              </span>
              <span className="max-w-full text-sm font-medium break-words text-accent">
                {t.titles[titles.get(player.id)!]}
              </span>
              <span
                style={{ animationDelay: `${(2 - Math.min(2, player.place)) * 220}ms` }}
                className={`relative mt-2 grid w-full place-items-center rounded-t-cover font-serif text-title font-medium ${css.grow} ${heights[player.place]} ${clothOf(player.place)}`}
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-2 h-1 border-y border-current opacity-40"
                />
                <span className="sr-only">
                  {fill(t.place, { place: player.place + 1 })}
                </span>
                <span aria-hidden>{player.place + 1}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
