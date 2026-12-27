import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { getFriendScores } from "@/lib/battle/rooms";
import { getMessages } from "@/lib/i18n/server";
import { Podium } from "./Podium";

/** This week's best scores, of you and your friends, for each game. */
export async function Leaderboard() {
  const { battle: t } = await getMessages();
  const week = await getFriendScores();
  if (!week) return null;
  return (
    <section className="min-w-0">
      <h2 className="font-serif text-title font-medium">{t.weekTitle}</h2>
      <p className="mt-1 text-sm text-muted">{t.weekAbout}</p>
      {week.scores.length === 0 ? (
        <div className="mt-4">
          <EmptyState kind="trophy" text={t.weekEmpty} />
        </div>
      ) : (
        <Podium scores={week.scores} />
      )}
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
