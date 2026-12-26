import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { InviteForm } from "@/components/battle/InviteForm";
import { LanguagePicker } from "@/components/ui/LanguagePicker";
import { toCode } from "@/lib/battle/shared";
import { getMessages } from "@/lib/i18n/server";
import { getUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const { battle } = await getMessages();
  return { title: `${battle.invited} · BookedIn` };
}

/**
 * Where invite links lead. It sits outside (app), whose layout sends everyone
 * who is not logged in to the landing page and so would lose the room.
 */
export default async function InvitePage({
  params,
}: PageProps<"/battle/[code]/invite">) {
  const code = toCode((await params).code);
  if (!code) notFound();
  if (await getUser()) redirect(`/battle/${code}`);
  const { battle: t } = await getMessages();
  return (
    <main className="mx-auto max-w-[448px] px-6 py-4">
      <div className="flex items-center justify-between">
        <p className="font-serif text-section font-medium text-accent">
          BookedIn
        </p>
        <LanguagePicker />
      </div>
      <h1 className="mt-12 text-center font-serif text-title font-medium text-balance">
        {t.invited}
      </h1>
      <p className="mt-4 text-center text-balance text-muted">{t.games.scribble.about}</p>
      <InviteForm code={code} />
    </main>
  );
}
