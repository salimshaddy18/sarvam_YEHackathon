import type { Metadata } from "next";
import Link from "next/link";
import { HostForm } from "@/components/battle/HostForm";
import { JoinForm } from "@/components/battle/JoinForm";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMyRooms } from "@/lib/battle/rooms";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const { battle } = await getMessages();
  return { title: `${battle.title} · BookedIn` };
}

/** Host a room, join a friend's, or go back to one you are in. */
export default async function BattlePage() {
  await requireUser();
  const { battle: t } = await getMessages();
  const rooms = await getMyRooms();

  return (
    <PageTransition>
      <main className="mx-auto max-w-[560px] px-6 pt-8 lg:pt-12">
        <h1 className="text-center font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        <p className="mt-4 text-center text-muted">{t.intro}</p>
        {rooms === null && (
          <p role="alert" className="mt-8 text-center text-danger">
            {t.errors.failed}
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
        <HostForm />
        <JoinForm />
      </main>
    </PageTransition>
  );
}
