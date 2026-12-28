import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Arena } from "@/components/battle/Arena";
import css from "@/components/battle/arena.module.css";
import { Unlocks } from "@/components/battle/Unlocks";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMyAwards, getMyRooms } from "@/lib/battle/rooms";
import { inviteCookie, toCode } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import { requireMe, requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const { battle } = await getMessages();
  return { title: `${battle.title} · BookedIn` };
}

/** The Book Arena: open a room, play alone, or join a friend. The games are in the room. */
export default async function BattlePage() {
  const user = await requireMe();
  const t = (await getMessages()).battle;
  const [rooms, awards] = user.id
    ? await Promise.all([getMyRooms(), getMyAwards(), requireUser()])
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
        <Arena rooms={rooms ?? []} />
      </main>
    </PageTransition>
  );
}
