import { getMyHistory } from "@/lib/battle/rooms";
import { playerName, type PastGame } from "@/lib/battle/shared";
import { formatDay, today } from "@/lib/habit";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";

const shown = 5;

/** Past games, one quiet line each. The older ones wait behind a tap. */
export async function History() {
  const [games, messages, language] = await Promise.all([
    getMyHistory(),
    getMessages(),
    getLanguage(),
  ]);
  const { battle: t, auth } = messages;
  if (games.length === 0) return null;

  const now = today();
  const ago = new Intl.RelativeTimeFormat(`${language}-u-nu-latn`, { numeric: "auto" });
  const when = (day: string) => {
    const days = Math.round((Date.parse(now) - Date.parse(day)) / 86_400_000);
    return days < 2
      ? ago.format(-days, "day")
      : formatDay(day, language, { day: "numeric", month: "short" });
  };
  const against = ({ players, rival }: PastGame) =>
    players < 2
      ? t.history.alone
      : players > 2
        ? fill(t.history.players, { count: players })
        : rival
          ? playerName(rival, auth.guestName)
          : auth.guestName;

  const lines = (some: PastGame[]) => (
    <ul className="divide-y divide-line">
      {some.map((game) => (
        <li key={game.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
          <span className="min-w-0 break-words">
            {t.games[game.game].name}
            <span className="text-muted"> · {against(game)}</span>
          </span>
          <span className="text-sm text-muted tabular-nums">
            {game.rival
              ? `${game.score}–${game.rival.score}`
              : fill(t.points, { points: game.score })}
            {game.result && (
              <>
                {" · "}
                <span className={game.result === "won" ? "font-medium text-ink" : ""}>
                  {t.history[game.result]}
                </span>
              </>
            )}
            {" · "}
            {when(game.day)}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mt-6">
      <h3 className="text-sm font-medium">{t.history.title}</h3>
      {lines(games.slice(0, shown))}
      {games.length > shown && (
        <details className="group border-t border-line">
          <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm font-medium text-accent underline underline-offset-4 group-open:hidden">
            {t.history.older}
          </summary>
          {lines(games.slice(shown))}
        </details>
      )}
    </div>
  );
}
