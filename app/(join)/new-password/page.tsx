import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Frame } from "@/components/landing/Frame";
import { NewPasswordForm } from "@/components/landing/NewPasswordForm";
import { getMessages } from "@/lib/i18n/server";
import { resetCookie } from "@/lib/return-to";
import { getMe } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).account.newTitle} · BookedIn` };
}

/** Opens from the link in our email. Everyone else is sent to ask for one. */
export default async function NewPasswordPage() {
  if (!(await getMe()) || !(await cookies()).has(resetCookie))
    redirect("/forgot?old=1");
  const { account: t } = await getMessages();
  return (
    <Frame>
      <h1 className="mt-12 font-serif text-title font-medium text-balance">
        {t.newTitle}
      </h1>
      <NewPasswordForm />
    </Frame>
  );
}
