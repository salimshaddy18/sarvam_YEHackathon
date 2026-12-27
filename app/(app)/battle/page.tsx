import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Covers } from "@/components/battle/Covers";
import { EmoteArt } from "@/components/battle/Emote";
import { HostForm } from "@/components/battle/HostForm";
import { JoinForm } from "@/components/battle/JoinForm";
import { Leaderboard } from "@/components/battle/Leaderboard";
import { Achievements, Scores } from "@/components/battle/Record";
import { SoloForm } from "@/components/battle/SoloForm";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMyRooms } from "@/lib/battle/rooms";
import { inviteCookie, toCode } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const { battle } = await getMessages();
  return { title: `${battle.title} · BookedIn` };
}

/** Host a room, join a friend's, or go back to one you are in. */
export default async function BattlePage() {
  const user = await requireUser();
  const { battle: t } = await getMessages();
  const rooms = user.id ? await getMyRooms() : null;

  const invite = toCode((await cookies()).get(inviteCookie)?.value);

  return (
    <PageTransition>
      <main className="mx-auto overflow-x-clip max-w-[560px] px-6 pt-8 lg:max-w-[960px] lg:pt-12">
        <div className="relative mx-auto flex w-fit items-end justify-center">
          <EmoteArt
            kind="fire"
            live
            className="absolute -bottom-4 -left-1 z-10 size-16 lg:static lg:-mr-4 lg:size-32"
          />
          <Covers />
          <EmoteArt
            kind="wow"
            live
            className="absolute -right-1 -bottom-4 z-10 size-16 lg:static lg:-ml-4 lg:size-32"
          />
        </div>
        <h1 className="mt-8 text-center font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        <p className="mt-4 text-center text-muted">{t.intro}</p>
        {rooms === null && (
          <p role="alert" className="mt-8 text-center text-danger">
            {user.id ? t.errors.failed : t.errors.needAccount}
          </p>
        )}
        {invite && user.id && (
          <p className="mt-8 text-center">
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
        {rooms && rooms.length > 0 && (
          <section className="mt-8">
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
        <div className="lg:grid lg:grid-cols-2 lg:gap-16">
          <HostForm />
          <div className="min-w-0">
            <SoloForm />
            <JoinForm />
          </div>
        </div>
        {user.id && !user.guest && <Leaderboard />}
        <section className="mt-12">
          <h2 className="font-serif text-section font-medium">{t.yourBest}</h2>
          <Scores user={user} />
          <Achievements user={user} />
        </section>
      </main>
    </PageTransition>
  );
}
