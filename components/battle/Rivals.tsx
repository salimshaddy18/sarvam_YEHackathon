"use client";

import { playerName, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";

/** How many books the others have found so far. Never which ones. */
export function Rivals({ room }: { room: Room }) {
  const { battle: t, auth } = useI18n().messages;
  return (
    <ul
      aria-label={t.rivals}
      className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2"
    >
      {room.players.map(
        (player, seat) =>
          !player.me && (
            <li key={player.id} className="flex min-w-0 items-center gap-2">
              <Avatar seat={seat} />
              <span className="min-w-0 text-sm">
                <span className="block max-w-24 truncate">
                  {playerName(player, auth.guestName)}
                </span>
                <span
                  key={player.found}
                  className="rise block font-medium tabular-nums"
                >
                  {fill(room.typing ? t.foundSoFar : t.foundOfFour, {
                    found: player.found,
                  })}
                </span>
              </span>
            </li>
          ),
      )}
    </ul>
  );
}
