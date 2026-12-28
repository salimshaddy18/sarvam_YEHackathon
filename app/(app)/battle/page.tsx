import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Arena } from "@/components/battle/Arena";
import css from "@/components/battle/arena.module.css";
import { JoinForm } from "@/components/battle/JoinForm";
import { Leaderboard } from "@/components/battle/Leaderboard";
import { Scores } from "@/components/battle/Record";
import { TrophyShelf } from "@/components/battle/TrophyShelf";
import { Unlocks } from "@/components/battle/Unlocks";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMyAwards, getMyRooms } from "@/lib/battle/rooms";
import { inviteCookie, quizBooks, toCode } from "@/lib/battle/shared";
import { getBooks } from "@/lib/books";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const { battle } = await getMessages();
  return { title: `${battle.title} · BookedIn` };
}

/** The Book Arena: start a game, join a friend's, or go back to one you are in. */
export default async function BattlePage() {
  const user = await requireUser();
  const messages = await getMessages();
  const t = messages.battle;
  const library = getBooks(await getLanguage(), messages);
  const shelf = quizBooks.flatMap(
    (slug) => library.find((book) => book.slug === slug) ?? [],
  );
  const [rooms, awards] = user.id
    ? await Promise.all([getMyRooms(), getMyAwards()])
    : [null, []];

  const invite = toCode((await cookies()).get(inviteCookie)?.value);

  return (
    <PageTransition>
      {user.id && <Unlocks awards={awards} user={user.id} />}
      <main className={css.page}>
        {rooms === null && (
          <p role="alert" className="px-6 py-4 text-center text-danger">
            {user.id ? t.errors.failed : t.errors.needAccount}
          </p>
        )}
        {invite && user.id && (
          <p className="px-6 py-2 text-center">
            {t.invited}{" "}
            <Link
              href={`/battle/${invite}`}
              transitionTypes={["forward"]}
              className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4"
            >
              {fill(t.openInvite, { code: invite })}
            </Link>
          </p>
        )}
        <div className="mt-3 sm:mt-4">
          <Arena shelf={shelf.map(({ slug, cover, title, author }) => ({ slug, cover, title, author }))} />
        </div>
        <div className="mx-auto grid max-w-[1120px] gap-16 px-6 py-16 lg:grid-cols-2">
          <div className="min-w-0">
            <JoinForm />
            {rooms && rooms.length > 0 && (
              <section className="mt-12">
                <h2 className="font-serif text-section font-medium">
                  {t.yourRooms}
                </h2>
                <ul className="mt-2 divide-y divide-line">
                  {rooms.map((room) => (
                    <li key={room.code}>
                      <Link
                        href={`/battle/${room.code}`}
                        transitionTypes={["forward"]}
                        className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-2"
                      >
                        <span className="font-medium text-accent">
                          {t.games[room.game].name} · {room.code}
                        </span>
                        <span className="text-sm text-muted">
                          {fill(t.playerCount, {
                            players: room.players,
                            seats: room.seats,
                          })}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="mt-12">
              <h2 className="font-serif text-section font-medium">{t.yourBest}</h2>
              <Scores user={user} />
            </section>
          </div>
          {user.id && !user.guest && <Leaderboard />}
        </div>
        {awards.length > 0 && <TrophyShelf awards={awards} guest={user.guest} />}
      </main>
    </PageTransition>
  );
}
