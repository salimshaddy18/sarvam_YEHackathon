import Link from "next/link";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getMyAwards, getMyBattles } from "@/lib/battle/rooms";
import { playerName, ways } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";
import { Awards } from "./Awards";
import { History } from "./History";
import { Leaderboard } from "./Leaderboard";

/** Every achievement in Battle, or why there is nothing to show. */
export async function Achievements({ user }: { user: User }) {
  const { battle: t } = await getMessages();
  const awards = user.id ? await getMyAwards() : [];
  if (awards.length > 0) return <Awards awards={awards} guest={user.guest} />;
  return (
    <section className="pb-8">
      <h2 className="font-serif text-title font-medium">{t.awardsTitle}</h2>
      {user.id ? (
        <p role="alert" className="mt-1 text-danger">{t.errors.failed}</p>
      ) : (
        <p className="mt-1 text-muted">{t.awardsGuest}</p>
      )}
    </section>
  );
}

/** Best scores and how you did against friends. Only accounts keep them. */
export async function Scores({ user, away = false }: { user: User; /** Shown outside Battle, so it links there. */ away?: boolean }) {
  const { battle: t, account, auth, profile } = await getMessages();
  if (!user.id || user.guest)
    return (
      <>
        <p className="mt-2 text-muted">{t.saveBest}</p>
        {user.id && (
          <Link href="/profile/account" className={`mt-4 ${buttonStyle("quiet")}`}>
            {account.keep}
          </Link>
        )}
      </>
    );
  const record = await getMyBattles();
  if (!record)
    return (
      <p role="alert" className="mt-2 text-danger">
        {t.errors.failed}
      </p>
    );
  if (record.pick === null && record.type === null && record.topic == null && record.guess == null && record.story == null && record.book == null)
    return (
      <>
        <EmptyState kind="clock" text={profile.noGames}>
          {away && (
            <Link href="/battle" className={buttonStyle("quiet")}>
              {t.playBattle}
            </Link>
          )}
        </EmptyState>
        <Leaderboard />
      </>
    );

  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {ways.map((way) => (
          <div key={way}>
            <dt className="text-sm text-muted">
              {way === "type" ? t.naming : way === "pick" ? t.pick : t.games[way].name}
            </dt>
            <dd className="font-serif text-title font-medium text-accent tabular-nums">
              {record[way] ?? "–"}
            </dd>
          </div>
        ))}
      </dl>
      {record.played > 0 && (
        <p className="mt-2 text-sm text-muted">
          {fill(t.wonOf, { won: record.won, played: record.played })}
        </p>
      )}
      {record.friends.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {record.friends.map((friend) => (
            <li key={friend.username} className="py-2 break-words">
              {fill(t.versus, {
                mine: friend.mine,
                name: playerName(friend, auth.guestName),
                theirs: friend.theirs,
              })}
            </li>
          ))}
        </ul>
      )}
      <History />
      <Leaderboard />
    </>
  );
}
