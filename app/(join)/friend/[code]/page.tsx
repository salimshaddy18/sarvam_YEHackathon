import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ReaderBook } from "@/components/card/ReaderBook";
import { Frame } from "@/components/landing/Frame";
import { AcceptLink } from "@/components/profile/AcceptLink";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { titleOf } from "@/lib/card";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import { getInviter } from "@/lib/readers";
import { getMe } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).friendLink.share };
}

/**
 * Where friend links lead. It sits outside (app), so people see who invites
 * them before they log in. proxy.ts brings them back here after that.
 */
export default async function FriendLinkPage({
  params,
}: PageProps<"/friend/[code]">) {
  const { code } = await params;
  const [messages, me, inviter] = await Promise.all([
    getMessages(),
    getMe(),
    getInviter(code),
  ]);
  const t = messages.friendLink;
  if (inviter && inviter.id === me?.id) redirect("/profile?tab=friends");
  return (
    <Frame>
      {inviter ? (
        <div className="mt-8 text-center">
          <div aria-hidden className="mx-auto w-48">
            <ReaderBook
              card={inviter.card}
              title={titleOf(inviter.card, messages.card)}
              name={inviter.name}
            />
          </div>
          <h1 className="mt-8 font-serif text-title font-medium text-balance break-words">
            {fill(t.title, { name: inviter.name })}
          </h1>
          <p className="mt-4 text-balance text-muted">{t.about}</p>
          <div className="mt-8">
            {me ? (
              <AcceptLink code={code} />
            ) : (
              <Link href="/" className={`w-full ${buttonStyle("primary")}`}>
                {t.join}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-12">
          <h1 className="sr-only">{messages.friendLink.share}</h1>
          <EmptyState tall kind="globe" text={t.gone}>
            <Link href="/" className={buttonStyle("primary")}>
              {messages.trouble.home}
            </Link>
          </EmptyState>
        </div>
      )}
    </Frame>
  );
}
