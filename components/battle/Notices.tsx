"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { join } from "@/app/(app)/battle/actions";
import { db } from "@/components/reading/db";
import { Button, buttonStyle } from "@/components/ui/Button";
import { turnsEvent, type Turn } from "@/components/ui/useTurns";
import { faces, playerName } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import { fill } from "@/lib/i18n/languages";
import { EmoteArt } from "./Emote";
import { chirp } from "./sound";
import { useNews, type News } from "./useNews";

const joinSteadily = steady(join, () => ({ error: "failed" }));

const keyOf = ({ id, code, at }: Pick<News, "id" | "code" | "at">) => `${code ?? id} ${at}`;
const store = "bookedin:news-seen";

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(store) ?? "[]");
  } catch {
    return [];
  }
}

/**
 * A friend's invite, request or finished turn, on whatever screen this person is. It stays
 * until they answer, one at a time, and waits while a game is running.
 */
export function Notices({ user }: { user: string }) {
  const { news, look } = useNews(user);
  const path = usePathname();
  const [seen, setSeen] = useState<string[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  useEffect(() => {
    const hear = (event: Event) => setTurns((event as CustomEvent<Turn[]>).detail);
    window.addEventListener(turnsEvent, hear);
    return () => window.removeEventListener(turnsEvent, hear);
  }, []);
  // The first news arrives after the page is shown, so this can wait for it.
  const next = news.find(
    (item) => // Profile already shows the requests.
      path !== (item.code ? `/battle/${item.code}` : "/profile") && !seen.includes(keyOf(item)) && !readSeen().includes(keyOf(item)),
  );
  const invited = next && keyOf(next);
  // Reading already shows whose turn it is, and in a room it would cover the game.
  const turn = path === "/read" || path.startsWith("/read/relay/") || path.startsWith("/battle/")
    ? undefined
    : turns.find((item) => !seen.includes(keyOf(item)) && !readSeen().includes(keyOf(item)));
  const key = invited ?? (turn && keyOf(turn));
  const play = Boolean(next?.code);

  // An invite is over once they are in the room.
  useEffect(look, [look, path]);

  useEffect(() => {
    if (key && play && !document.querySelector("[data-playing]")) chirp(null);
  }, [key, play]);

  const putAway = () => {
    if (!key) return;
    setSeen((now) => [...now, key]);
    try {
      localStorage.setItem(store, JSON.stringify([...readSeen(), key].slice(-50)));
    } catch {
      // Then it comes back the next time the app opens.
    }
  };

  return (
    <div
      role="status"
      className="in-[body:has([data-playing])]:hidden pointer-events-none fixed inset-x-4 top-4 z-40 mx-auto max-w-[400px]"
    >
      {next ? (
        <Notice key={key} item={next} onAway={putAway} onDone={look} />
      ) : (
        turn && <TurnNotice key={key} turn={turn} onAway={putAway} />
      )}
    </div>
  );
}

function Notice({ item, onAway, onDone }: { item: News; onAway: () => void; onDone: () => void }) {
  const { messages } = useI18n();
  const { battle: t, profile, auth } = messages;
  const [joined, joining, wait] = useActionState(joinSteadily, {});
  const [state, setState] = useState<"working" | "failed" | null>(null);
  const name = playerName(item, auth.guestName);
  const busy = wait || state === "working";

  const accept = async () => {
    setState("working");
    const result = await db()
      ?.from("friendships")
      .update({ status: "accepted" })
      .match({ requester: item.id, addressee: (await db()?.auth.getSession())?.data.session?.user.id });
    if (!result || result.error) return setState("failed");
    onAway();
    onDone();
  };

  const error = joined.error ? t.errors[joined.error] : state === "failed" ? profile.friendsFailed : "";
  return (
    <div className="rise pointer-events-auto rounded-sheet border border-line bg-surface p-4 shadow-float">
      <div className="flex items-center gap-4">
        <EmoteArt kind={item.game ? faces[item.game] : "lamp"} live className="size-16 shrink-0" />
        <div className="min-w-0">
          <p className="font-serif text-book font-medium text-balance break-words">
            {fill(item.code ? t.friends.wants : profile.wantsToBeFriends, { name })}
          </p>
          {item.game && (
            <p className="mt-1 text-sm text-muted">
              {t.games[item.game].name} · {fill(t.roomTitle, { code: item.code ?? "" })}
            </p>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button type="button" variant="quiet" onClick={onAway} className="px-3">
          {t.friends.later}
        </Button>
        {item.code ? (
          <form action={joining} className="grid">
            <input type="hidden" name="code" value={item.code} />
            <Button disabled={busy} className="px-3">
              {t.friends.join}
            </Button>
          </form>
        ) : (
          <Button type="button" disabled={busy} onClick={accept} className="px-3">
            {profile.accept}
          </Button>
        )}
      </div>
    </div>
  );
}

function TurnNotice({ turn, onAway }: { turn: Turn; onAway: () => void }) {
  const { relay, battle, auth } = useI18n().messages;
  const name = turn.name.startsWith("guest_") ? auth.guestName : turn.name;
  return (
    <div className="rise pointer-events-auto rounded-sheet border border-line bg-surface p-4 shadow-float">
      <div className="flex items-center gap-4">
        <EmoteArt kind="lamp" live className="size-16 shrink-0" />
        <div className="min-w-0">
          <p className="font-serif text-book font-medium text-balance break-words">
            {fill(relay.turnNews, { name })}
          </p>
          <p className="mt-1 text-sm text-muted">{relay.title}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button type="button" variant="quiet" onClick={onAway} className="px-3">
          {battle.friends.later}
        </Button>
        <Link
          href={`/read/relay/${turn.id}`}
          onNavigate={onAway}
          className={buttonStyle("primary")}
        >
          {relay.open}
        </Link>
      </div>
    </div>
  );
}
