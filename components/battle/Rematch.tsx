"use client";

import { useActionState, useEffect } from "react";
import { rematch } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { playerName, type Room } from "@/lib/battle/shared";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import css from "./fun.module.css";
import { StartForm, StartNow } from "./StartForm";

const rematchSteadily = steady(rematch, () => ({ error: "failed" }));

/** One tap from everyone here, and the same game starts again. */
export function Rematch({ room, refresh }: { room: Room; refresh: () => void }) {
  const { battle: t, auth } = useI18n().messages;
  const [state, action, pending] = useActionState(rematchSteadily, {});
  useEffect(() => {
    refresh();
  }, [state, refresh]);

  const alone = room.players.length < 2;
  const name = (player: Room["players"][number]) => playerName(player, auth.guestName);
  const me = room.players.find((player) => player.me);
  const others = room.players.filter((player) => !player.me);
  const keen = others.filter((player) => player.again);
  const missing = others.filter((player) => !player.again && player.here);
  // Nobody else is here to tap, so it waits for them to come back.
  const awaited = missing.length > 0 ? missing : keen.length > 0 ? [] : others;

  const note = me?.again
    ? alone || awaited.length === 0
      ? t.again.starting
      : awaited.length === 1
        ? fill(t.again.waiting, { name: name(awaited[0]) })
        : fill(t.again.waitingMany, { count: awaited.length })
    : keen.length > 0
      ? fill(t.again.wants, { name: name(keen[0]) })
      : "";

  return (
    <section className="mt-8 text-center">
      {others.length === 1 && me && (me.wins ?? 0) + (others[0].wins ?? 0) > 0 && (
        <Tally room={room} />
      )}
      <form action={action}>
        <input type="hidden" name="code" value={room.code} />
        {/* It still works after a tap, in case the last one we waited for left. */}
        <Button disabled={pending} variant={me?.again ? "quiet" : "primary"} className="w-full">
          {alone ? t.playAgain : t.again.button}
        </Button>
      </form>
      <p role="status" className="mt-2 min-h-6 text-balance break-words">
        {note}
      </p>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
      {me?.host && (room.game === "scribble" || !alone) && (
        <details>
          <summary className="mx-auto flex min-h-11 w-fit cursor-pointer items-center text-sm font-medium text-accent underline underline-offset-4">
            {room.game === "scribble" ? t.again.settings : t.again.now}
          </summary>
          {room.game === "scribble" ? (
            <StartForm room={room} onStart={refresh} quiet />
          ) : (
            <StartNow room={room} onStart={refresh} quiet />
          )}
        </details>
      )}
    </section>
  );
}

/** Games won in this room, you against your friend. */
function Tally({ room }: { room: Room }) {
  const { language, messages } = useI18n();
  const { battle: t, auth } = messages;
  const number = new Intl.NumberFormat(localeOf(language));
  const seated = room.players.map((player, seat) => ({ ...player, seat }));
  const me = seated.find((player) => player.me)!;
  const friend = seated.find((player) => !player.me)!;
  const side = (player: typeof me) => (
    <span className="flex min-w-0 flex-col items-center gap-1">
      <Avatar seat={player.seat} />
      <span className="line-clamp-2 max-w-full text-sm break-words">
        {player.me ? t.you : playerName(player, auth.guestName)}
      </span>
    </span>
  );
  return (
    <div className="mb-6">
      <p className="sr-only">
        {fill(t.versus, {
          mine: me.wins ?? 0,
          name: playerName(friend, auth.guestName),
          theirs: friend.wins ?? 0,
        })}
      </p>
      <div aria-hidden className="mx-auto grid max-w-80 grid-cols-[1fr_auto_1fr] items-center gap-4">
        {side(me)}
        <span className={`font-serif text-display font-medium tabular-nums ${css.stamp}`}>
          {number.format(me.wins ?? 0)}–{number.format(friend.wins ?? 0)}
        </span>
        {side(friend)}
      </div>
    </div>
  );
}
