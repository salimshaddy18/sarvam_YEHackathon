"use client";

import { Check, Crown, Flame, Mic } from "lucide-react";
import { guessClues, playerName, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import css from "./fun.module.css";
import { CountUp, signedPoints } from "./Points";

/** Everyone in one row, best score first. They change places as they overtake. */
export function Lineup({
  room,
  done,
  className = "",
}: {
  room: Room;
  /** Ids of those who are ready. They get a tick. */
  done?: string[];
  className?: string;
}) {
  const { language, messages } = useI18n();
  const { battle: t, auth } = messages;
  const many = room.players.length;
  const order = room.players.toSorted((a, b) => b.score - a.score);
  const [before, after] = t.points.split("{points}");
  const phase = (room.round ?? room.guess ?? room.party ?? room.story)?.phase;
  const talker = phase === "turn" || phase === "settle" ? room.story?.turns[room.story.turn - 1] : null;
  const shown = phase === "reveal" || room.quiz?.phase === "show";

  return (
    <ul
      aria-label={t.scores}
      className={`mx-auto flex ${className}`}
      // The stage adds 48 px of padding on each side.
      style={{ maxWidth: many * 112 + 96 }}
    >
      {room.players.map((player, seat) => {
        const rank = order.indexOf(player);
        return (
          <li
            key={player.id}
            // Only the picture moves, so everyone keeps their place in the list.
            style={{ width: `${100 / many}%`, transform: `translateX(${(rank - seat) * 100}%)` }}
            className={`flex min-w-0 flex-col items-center text-center transition-transform duration-(--slow) ease-glide ${player.here ? "" : "opacity-60"}`}
          >
            <span className="relative rounded-full ring-2 ring-ink">
              <Avatar seat={seat} small />
              {many > 1 && rank === 0 && player.score > 0 && (
                <Crown
                  aria-hidden
                  size={20}
                  strokeWidth={1.5}
                  className={`absolute -top-3 -left-2 -rotate-12 fill-highlight text-ink ${css.stamp}`}
                />
              )}
              {many > 1 && done?.includes(player.id) && (
                <span
                  aria-hidden
                  className={`absolute -right-2 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-ink bg-surface text-accent ${css.stamp}`}
                >
                  <Check size={16} strokeWidth={2.5} />
                </span>
              )}
              {many > 1 && player.id === talker && (
                <span
                  aria-hidden
                  className={`absolute -right-3 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-ink bg-accent text-on-accent ${css.stamp}`}
                >
                  <Mic size={16} strokeWidth={1.5} />
                </span>
              )}
              {room.round && (player.streak ?? 0) >= 3 && (
                <span
                  key={player.streak}
                  className={`absolute -right-3 -bottom-1 grid size-5 place-items-center rounded-full bg-highlight text-ink ${css.stamp}`}
                >
                  <Flame
                    role="img"
                    aria-label={fill(t.inARow, { count: player.streak! })}
                    size={16}
                    strokeWidth={1.5}
                  />
                </span>
              )}
            </span>
            <span
              className={`mt-1 max-w-full truncate px-1 text-sm ${player.me ? "font-medium" : ""} ${many > 4 ? "max-lg:sr-only" : ""}`}
            >
              {player.me ? t.you : playerName(player, auth.guestName)}
            </span>
            <span className={`font-medium tabular-nums ${many > 4 ? "max-lg:text-sm" : ""}`}>
              <span className="sr-only">{before}</span>
              <CountUp to={player.score} />
              <span className="sr-only">{after}</span>
              {shown && player.gained !== 0 && (
                <span className="rise ml-1 inline-block text-sm font-normal text-muted max-sm:sr-only">
                  {signedPoints(player.gained, language)}
                </span>
              )}
            </span>
            {/* How many clues they opened. Fewer is better. */}
            {many > 1 && room.guess && phase === "play" && (
              <span key={`${player.clues}${player.done}`} className="flex h-2 gap-1">
                <span className="sr-only">
                  {!player.done
                    ? fill(t.guess.onClue, { clue: player.clues ?? 1 })
                    : player.gained > 0
                      ? t.guess.solved
                      : t.guess.out}
                </span>
                {Array.from({ length: guessClues }, (_, i) => (
                  <span
                    key={i}
                    aria-hidden
                    className={`h-2 w-1 rounded-[1px] ${i < (player.clues ?? 1) ? "bg-accent" : "bg-ink/20"}`}
                  />
                ))}
              </span>
            )}
            {/* How many books they found so far. Never which ones. */}
            {many > 1 && room.round && phase === "play" && (
              <span key={player.found} className="flex h-2 gap-1">
                <span className="sr-only">
                  {fill(room.typing ? t.foundSoFar : t.foundOfFour, { found: player.found })}
                </span>
                {room.typing
                  ? player.found > 0 && <Check aria-hidden size={16} strokeWidth={1.5} />
                  : [1, 2, 3, 4].map((book) => (
                      <span
                        key={book}
                        aria-hidden
                        className={`h-2 w-1 rounded-[1px] ${book <= player.found ? `bg-accent ${book === player.found ? css.stamp : ""}` : "bg-ink/20"}`}
                      />
                    ))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
