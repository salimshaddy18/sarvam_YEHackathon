import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { JoinForm } from "@/components/battle/JoinForm";
import { RoomView } from "@/components/battle/RoomView";
import { PageTransition } from "@/components/ui/PageTransition";
import { getRoom } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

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
}: PageProps<"/battle/[code]">) {
  await requireUser();
  const typed = (await params).code;
  const code = toCode(typed);
  if (!code) notFound();
  if (code !== typed) redirect(`/battle/${code}`);
  const { battle: t } = await getMessages();
  const room = await getRoom(code);

  return (
    <PageTransition>
      <main className="mx-auto max-w-[560px] px-6 pt-8 lg:pt-12">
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
          <RoomView first={room} />
        )}
      </main>
    </PageTransition>
  );
}
