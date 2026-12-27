"use client";

import { Crown } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { playerName, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { EmoteArt, Lettering } from "./Emote";
import css from "./fun.module.css";
import { Points } from "./Points";
import { play } from "./sound";

/** Who came first, and what to say about it. */
export function useOutcome(room: Room) {
  const { battle: t, auth } = useI18n().messages;
  const top = Math.max(...room.players.map((player) => player.score));
  const winners = room.players
    .map((player, seat) => ({ ...player, seat }))
    .filter((player) => player.score === top);
  const alone = room.players.length < 2;
  const text =
    top === 0
      ? t.nobodyWon
      : winners.length > 1
        ? t.draw
        : winners[0].me
          ? t.youWon
          : fill(t.won, { name: playerName(winners[0], auth.guestName) });
  /** How much better this was than the best game before it. */
  const beat =
    room.best?.fresh && room.best.before ? room.best.score - room.best.before : 0;
  return { top, winners, alone, text, beat, mine: !alone && winners.some((p) => p.me) };
}

/** A curtain with the winner on it, once, when a game ends. */
export function Finale({ room, onDone }: { room: Room; onDone: () => void }) {
  const t = useI18n().messages.battle;
  const { top, winners, alone, text, beat, mine } = useOutcome(room);
  const [leaving, setLeaving] = useState(false);
  const happy = alone || mine;

  useEffect(() => {
    play(happy ? "win" : "end");
    const best = beat ? setTimeout(() => play("best"), 1900) : undefined;
    const leave = setTimeout(() => setLeaving(true), beat ? 5000 : 3800);
    return () => {
      clearTimeout(best);
      clearTimeout(leave);
    };
  }, [happy, beat]);
  useEffect(() => {
    if (!leaving) return;
    // The winner is at the top, whatever was on screen before the curtain.
    scrollTo({ top: 0, behavior: "instant" });
    const timer = setTimeout(onDone, 320);
    return () => clearTimeout(timer);
  }, [leaving, onDone]);

  return (
    <div
      onClick={() => setLeaving(true)}
      className={`fixed inset-0 z-40 grid place-items-center overflow-hidden bg-accent px-6 text-center text-on-accent ${leaving ? css.lift : css.curtain}`}
    >
      <Rays />
      <FallingPages />
      <div role="status" className="relative flex max-w-full flex-col items-center">
        {alone ? (
          <EmoteArt kind="trophy" live className="size-40 lg:size-56" />
        ) : (
          <div className="flex justify-center gap-4">
            {winners.slice(0, 3).map((player) => (
              <span key={player.id} className="flex flex-col items-center">
                <Crown
                  aria-hidden
                  size={64}
                  strokeWidth={1.5}
                  className={`-mb-2 fill-highlight text-on-accent ${css.crown}`}
                />
                <span className={`rounded-full border-4 border-highlight bg-paper p-2 ${css.seal}`}>
                  <span className="grid size-24 place-items-center [&>*]:scale-[2.2]">
                    <Avatar seat={player.seat} />
                  </span>
                </span>
              </span>
            ))}
          </div>
        )}
        <p className="mt-6 max-w-full font-serif text-title font-medium text-balance break-words lg:text-display">
          <Lettering text={alone ? t.gameOver : text} />
        </p>
        <p className="mt-2 font-serif text-section font-medium">
          <Points value={top} />
        </p>
        {beat > 0 && (
          <p
            className={`mt-6 -rotate-2 rounded-control bg-highlight px-4 py-2 font-serif text-section font-medium text-balance text-ink ${css.stamp}`}
            style={{ animationDelay: "1900ms" }}
          >
            {t.beatBest}
          </p>
        )}
      </div>
      <button
        type="button"
        className="absolute bottom-8 min-h-11 cursor-pointer rounded-control border border-current px-6 font-medium"
      >
        {t.skip}
      </button>
    </div>
  );
}

const Rays = () => (
  <svg
    aria-hidden
    viewBox="-100 -100 200 200"
    className={`absolute size-[160vmax] fill-on-accent opacity-10 ${css.rays}`}
  >
    {Array.from({ length: 14 }, (_, i) => (
      <path key={i} d="M0 0L-11-100H11Z" transform={`rotate(${(i * 360) / 14})`} />
    ))}
  </svg>
);

const FallingPages = () => (
  <div aria-hidden className="absolute inset-0">
    {Array.from({ length: 40 }, (_, i) => (
      <span
        key={i}
        className={`absolute top-0 rounded-[2px] ${i % 3 ? "h-4 w-3" : "h-6 w-4"} ${["bg-highlight", "bg-paper", "bg-highlight", "bg-on-accent"][i % 4]} ${css.fall}`}
        style={
          {
            left: `${(i * 37) % 100}%`,
            "--x": `${((i * 53) % 120) - 60}px`,
            "--turn": `${((i * 197) % 900) - 450}deg`,
            "--time": `${2200 + ((i * 7) % 6) * 300}ms`,
            "--wait": `${350 + ((i * 11) % 12) * 90}ms`,
          } as CSSProperties
        }
      />
    ))}
  </div>
);
