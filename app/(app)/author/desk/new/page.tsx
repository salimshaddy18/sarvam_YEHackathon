import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { endSession } from "@/app/login/actions";
import { PublishForm } from "@/components/author/PublishForm";
import { buttonStyle } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { getName } from "@/lib/card-store";
import { getMessages } from "@/lib/i18n/server";
import { canPublish, requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).author.newTitle} · BookedIn` };
}

export default async function PublishPage() {
  const user = await requireUser();
  const { auth, author: t } = await getMessages();
  const allowed = canPublish(user);
  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6">
        <Link
          href={allowed ? "/author/desk" : "/profile?tab=shelf"}
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          {allowed ? t.backToDesk : t.backToProfile}
        </Link>
        <h1 className="mt-4 font-serif text-title font-medium text-balance">
          {t.newTitle}
        </h1>
        {allowed ? (
          <PublishForm
            author={await getName(user)}
            username={user.username}
          />
        ) : (
          <div className="mt-4 max-w-[560px]">
            <p className="font-serif text-book text-pretty">{t.needAccount}</p>
            <ConfirmButton
              label={auth.logOut}
              text={auth.guestLeave}
              keep={auth.guestStay}
              onYes={endSession}
              className={`mt-6 ${buttonStyle("primary")}`}
            />
          </div>
        )}
      </main>
    </PageTransition>
  );
}
