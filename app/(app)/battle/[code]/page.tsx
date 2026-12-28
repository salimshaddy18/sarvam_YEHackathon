import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { JoinForm } from "@/components/battle/JoinForm";
import { RoomView } from "@/components/battle/RoomView";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMyAwards, getRoom } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import { getBooks } from "@/lib/books";
import { books } from "@/lib/books/data";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { requireMe, requireUser } from "@/lib/session";

export async function generateMetadata({
  params,
}: PageProps<"/battle/[code]">): Promise<Metadata> {
  const { battle } = await getMessages();
  const code = toCode((await params).code) ?? "";
  return { title: `${fill(battle.roomTitle, { code })} · BookedIn` };
}

/** One room. Someone who opens a friend's link is asked to join first. */
export default async function RoomPage({
  params,
  searchParams,
}: PageProps<"/battle/[code]">) {
  await requireMe();
  const typed = (await params).code;
  const code = toCode(typed);
  if (!code) notFound();
  if (code !== typed) redirect(`/battle/${code}`);
  const messages = await getMessages();
  const t = messages.battle;
  const [user, room, awards] = await Promise.all([
    requireUser(),
    getRoom(code),
    getMyAwards(),
  ]);
  const language = await getLanguage();
  const library = getBooks(language, messages).map(
    ({ slug, cover, title, author, pages }) => {
      const english = books.find((book) => book.slug === slug)?.text.en;
      return {
        slug,
        cover,
        title,
        author,
        pages,
        by: english?.author ?? author,
        name: english?.title ?? title,
      };
    },
  );

  return (
    <PageTransition>
      <main
        className={`mx-auto overflow-x-clip has-data-wide:overflow-x-visible max-w-[560px] px-6 pt-8 lg:pt-12 ${typeof room === "string" ? "" : "lg:max-w-[1120px]"}`}
      >
        {room === "failed" ? (
          <p role="alert" className="text-center text-danger">
            {t.errors.failed}
          </p>
        ) : room === "outside" ? (
          <>
            <h1 className="text-center font-serif text-title font-medium text-balance">
              {t.invited}
            </h1>
            <JoinForm code={code} />
          </>
        ) : (
          <RoomView first={room} library={library} awards={awards} user={user.id ?? ""} solo={"alone" in (await searchParams)} />
        )}
      </main>
    </PageTransition>
  );
}
