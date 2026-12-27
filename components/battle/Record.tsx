import { getMyAwards, getMyBattles } from "@/lib/battle/rooms";
import { playerName } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";
import { Awards } from "./Awards";

/** What someone has done in Battle: scores, friends and achievements. */
export async function Record({ user }: { user: User }) {
  const { battle: t } = await getMessages();
  const awards = user.id ? await getMyAwards() : [];
  return (
    <>
      <Scores user={user} />
      {awards.length > 0 && <Awards awards={awards} guest={user.guest} t={t} />}
    </>
  );
}

/** Best scores and how you did against friends. Only accounts keep them. */
async function Scores({ user }: { user: User }) {
  const { battle: t, auth, profile } = await getMessages();
  if (!user.id || user.guest)
    return <p className="mt-2 text-muted">{t.saveBest}</p>;
  const record = await getMyBattles();
  if (!record)
    return (
      <p role="alert" className="mt-2 text-danger">
        {t.errors.failed}
      </p>
    );
  if (record.pick === null && record.type === null && record.topic == null)
    return <p className="mt-2 text-muted">{profile.noGames}</p>;

  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {(["pick", "type", "topic"] as const).map((way) => (
          <div key={way}>
            <dt className="text-sm text-muted">
              {way === "topic" ? t.games[way].name : way === "type" ? t.naming : t.pick}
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
    </>
  );
}
