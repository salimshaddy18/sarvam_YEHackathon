"use client";

import { Flame, Plus } from "lucide-react";
import { playerName, type Room } from "@/lib/battle/shared";
import { callNames, giveTitles } from "@/lib/battle/titles";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import css from "./fun.module.css";
import { Points } from "./Points";

/** Who is here. Once a game has started, a race to the most points. */
export function PlayerList({
  room,
  pages = 0,
}: {
  room: Room;
  /** In the book they are reading together. */
  pages?: number;
}) {
  const { language, messages } = useI18n();
  const { battle: t, auth } = messages;
  const scored = room.status !== "waiting";
  const seated = room.players.map((player, seat) => ({ ...player, seat }));
  const players = scored
    ? seated.toSorted((a, b) => b.score - a.score)
    : seated;
  const titles =
    room.game === "scribble" && room.status === "finished" && room.players.length > 1
      ? giveTitles(room.players, room.typing)
      : null;
  const called = callNames(room);
  const number = new Intl.NumberFormat(localeOf(language));
  const top = Math.max(1, ...players.map((player) => player.score));

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-serif text-section font-medium">
          {scored ? t.scores : t.players}
        </h2>
        {/* Someone who played alone does not need to be counted. */}
        {(!scored || room.players.length > 1) && (
          <p aria-live="polite" className="text-sm text-muted">
            {fill(t.playerCount, {
              players: room.players.length,
              seats: room.seats,
            })}
          </p>
        )}
      </div>
      <ul className="mt-2">
        {players.map((player) => {
          const tags = [
            player.me && t.you,
            player.host && t.host,
            !player.here && t.away,
          ].filter(Boolean);
          return (
            <li key={player.id} className="rise flex items-center gap-3 py-2">
              <Avatar seat={player.seat} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <span
                      className={`min-w-0 break-words ${player.here ? "" : "text-muted"}`}
                    >
                      {playerName(player, auth.guestName)}
                    </span>
                    <span className="text-sm text-muted">
                      {tags.join(" · ")}
                    </span>
                    {room.round && (player.streak ?? 0) >= 3 && (
                      <span
                        key={player.streak}
                        className={`${css.stamp} inline-flex items-center gap-1 rounded-full bg-highlight px-2 text-sm font-medium text-ink`}
                      >
                        <Flame aria-hidden size={16} strokeWidth={1.5} />
                        {fill(t.inARow, { count: player.streak! })}
                      </span>
                    )}
                  </span>
                  {scored && (
                    <span className="shrink-0 text-right font-medium">
                      <Points value={player.score} />
                    </span>
                  )}
                </div>
                {(titles || called[player.id]) && (
                  <p className="text-sm font-medium text-accent">
                    {called[player.id]
                      ? t.party.titles[called[player.id]]
                      : t.titles[titles!.get(player.id)!]}
                  </p>
                )}
                {room.reading && !scored && (
                  <p className="text-sm text-muted">
                    {player.page
                      ? fill(t.reading.page, { page: number.format(player.page), pages: number.format(pages) })
                      : t.reading.notStarted}
                  </p>
                )}
                {room.quiz?.right && room.status === "finished" && (
                  <p className="text-sm text-muted">
                    {fill(t.quiz.score, {
                      right: number.format(room.quiz.right[player.id] ?? 0),
                      of: number.format(room.quiz.of),
                    })}
                  </p>
                )}
                {scored && (
                  <div
                    aria-hidden
                    className="mt-1 h-1 overflow-hidden rounded-full bg-line"
                  >
                    <div
                      className="h-full origin-left bg-accent transition-transform duration-(--slow) ease-glide"
                      style={{ transform: `scaleX(${player.score / top})` }}
                    />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {/* Seats that are still free. */}
      {!scored && room.players.length < room.seats && (
        <div aria-hidden className="mt-2 flex flex-wrap gap-2">
          {Array.from({ length: room.seats - room.players.length }, (_, i) => (
            <span key={i} className="grid size-10 place-items-center rounded-full border-2 border-dashed border-muted/60 text-muted">
              <Plus size={16} strokeWidth={1.5} />
            </span>
          ))}
        </div>
      )}
      {room.reading && !scored && (
        <p className="mt-2 text-sm text-muted">{t.reading.seen}</p>
      )}
    </section>
  );
}
