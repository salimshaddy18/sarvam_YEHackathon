import { Crown } from "lucide-react";
import Link from "next/link";
import { getFriendScores } from "@/lib/battle/rooms";
import { playerName, ways } from "@/lib/battle/shared";
import { getMessages } from "@/lib/i18n/server";

/** This week's best scores, of you and your friends, for each game. */
export async function Leaderboard() {
  const { battle: t, auth } = await getMessages();
  const week = await getFriendScores();
  if (!week) return null;
  const played = ways.filter((way) => week.scores.some((score) => score.way === way));

  return (
    <section className="mt-12">
      <h2 className="font-serif text-section font-medium">{t.weekTitle}</h2>
      <p className="mt-1 text-sm text-muted">{t.weekAbout}</p>
      {played.length === 0 && <p className="mt-4">{t.weekEmpty}</p>}
      <div className="mt-4 grid gap-x-16 gap-y-8 lg:grid-cols-2">
        {played.map((way) => (
          <div key={way}>
            <h3 className="font-medium">
              {way === "topic"
                ? t.games[way].name
                : `${t.games.scribble.name} · ${way === "type" ? t.naming : t.pick}`}
            </h3>
            <ol className="mt-2 divide-y divide-line border-t border-line">
              {week.scores
                .filter((score) => score.way === way)
                .map((score) => (
                  <li
                    key={score.username}
                    className={`flex min-h-12 items-center gap-3 py-2 ${score.me ? "font-medium" : ""}`}
                  >
                    <span className="grid w-6 shrink-0 place-items-center text-muted tabular-nums">
                      {score.place}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="min-w-0 break-words">
                        {score.me ? t.you : playerName(score, auth.guestName)}
                      </span>
                      {score.place === 1 && (
                        <Crown aria-hidden size={20} strokeWidth={1.5} className="shrink-0 fill-highlight" />
                      )}
                    </span>
                    <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                      {score.score}
                    </span>
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </div>
      {week.friends === 0 && (
        <p className="mt-4">
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4"
          >
            {t.weekAlone}
          </Link>
        </p>
      )}
    </section>
  );
}
