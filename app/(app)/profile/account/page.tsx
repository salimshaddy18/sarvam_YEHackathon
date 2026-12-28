import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ChangePassword,
  ChangeUsername,
  DeleteAccount,
  KeepAccount,
  Visibility,
} from "@/components/profile/Account";
import { Section } from "@/components/profile/Section";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMessages } from "@/lib/i18n/server";
import { getEmail, requireMe, requireUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).account.title} · BookedIn` };
}

/** Everything about the login: guests make theirs here, others change it. */
export default async function AccountPage() {
  const me = await requireMe();
  const supabase = me.id ? await getSupabase() : null;
  const [user, email, messages, settings] = await Promise.all([
    requireUser(),
    getEmail(),
    getMessages(),
    supabase?.from("profile_settings").select("visibility").maybeSingle(),
  ]);
  const { account: t, author } = messages;
  const title = user.guest ? t.keepTitle : t.title;

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-4">
        <Link
          href="/profile"
          transitionTypes={["back"]}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          {author.backToProfile}
        </Link>
        <h1 className="mt-4 font-serif text-title font-medium text-balance">
          {title}
        </h1>
        {user.guest ? (
          <div className="mb-12 max-w-[448px]">
            <p className="mt-2 text-pretty text-muted">{t.keepText}</p>
            <KeepAccount was={user.username} />
          </div>
        ) : (
          <p className="mt-1 mb-8 break-words text-muted">{email}</p>
        )}
        {/* The local test account has nothing to change. */}
        {user.id && (
          <>
            {!user.guest && (
              <>
                <Section id="change-username" title={messages.auth.username}>
                  <ChangeUsername username={user.username} />
                </Section>
                <Section id="change-password" title={messages.auth.password}>
                  <ChangePassword />
                </Section>
              </>
            )}
            <Section id="visibility" title={t.whoSees}>
              <Visibility
                saved={
                  settings?.data?.visibility === "public" ? "public" : "friends"
                }
              />
            </Section>
            <Section id="delete" title={t.delete}>
              <DeleteAccount username={user.username} guest={user.guest} />
            </Section>
          </>
        )}
      </main>
    </PageTransition>
  );
}
