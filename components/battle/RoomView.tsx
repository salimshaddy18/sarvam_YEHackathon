"use client";

import { useActionState, useState } from "react";
import { leave } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { playerName, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { useRoom } from "./useRoom";

/** The waiting room: the code to share, and who has come. */
export function RoomView({ first }: { first: Room }) {
  const { battle: t, auth } = useI18n().messages;
  const { room, lost } = useRoom(first);
  const [note, setNote] = useState("");
  const [state, action, pending] = useActionState(leave, {});

  const invite = async () => {
    const url = `${location.origin}/battle/${room.code}`;
    const text = fill(t.inviteText, { code: room.code });
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setNote(t.copied);
      }
    } catch (error) {
      // Closing the share menu is not a problem.
      if (error instanceof Error && error.name === "AbortError") return;
      setNote(t.copyFailed);
    }
  };

  return (
    <>
      <div className="text-center">
        <h1 className="font-serif text-title font-medium text-balance">
          {t.games[room.game].name}
        </h1>
        <p className="mt-2 text-muted">{t.games[room.game].about}</p>
        <p className="mt-8 text-sm text-muted">{t.code}</p>
        <p className="font-serif text-title font-medium tracking-[0.2em]">
          {room.code}
        </p>
      </div>
      <Button type="button" onClick={invite} className="mt-6 w-full">
        {t.invite}
      </Button>
      <p role="status" className="mt-2 min-h-5 text-center text-sm text-muted">
        {note}
      </p>

      <section className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="font-serif text-section font-medium">{t.players}</h2>
          <p aria-live="polite" className="text-sm text-muted">
            {fill(t.playerCount, {
              players: room.players.length,
              seats: room.seats,
            })}
          </p>
        </div>
        <ul className="mt-2 divide-y divide-line">
          {room.players.map((player) => {
            const tags = [
              player.me && t.you,
              player.host && t.host,
              !player.here && t.away,
            ].filter(Boolean);
            return (
              <li
                key={player.id}
                className="rise flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-2"
              >
                <span
                  className={`min-w-0 break-words ${player.here ? "" : "text-muted"}`}
                >
                  {playerName(player, auth.guestName)}
                </span>
                <span className="shrink-0 text-sm text-muted">
                  {tags.join(" · ")}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <p role="status" className="mt-4 min-h-5 text-sm text-muted">
        {lost ? t.reconnecting : t.notReady}
      </p>
      <form action={action} className="mt-6">
        <input type="hidden" name="code" value={room.code} />
        <Button variant="quiet" disabled={pending} className="w-full">
          {t.leave}
        </Button>
        {state.error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {t.errors[state.error]}
          </p>
        )}
      </form>
    </>
  );
}
