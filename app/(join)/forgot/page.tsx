import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/landing/ForgotForm";
import { Frame } from "@/components/landing/Frame";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).account.forgotTitle} · BookedIn` };
}

export default async function ForgotPage({
  searchParams,
}: PageProps<"/forgot">) {
  const { old } = await searchParams;
  const { account: t } = await getMessages();
  return (
    <Frame>
      <h1 className="mt-12 font-serif text-title font-medium text-balance">
        {t.forgotTitle}
      </h1>
      {old ? (
        <p role="alert" className="mt-4 text-danger">
          {t.linkOld}
        </p>
      ) : (
        <p className="mt-4 text-pretty text-muted">{t.forgotText}</p>
      )}
      <ForgotForm />
      <Link
        href="/"
        className="mt-4 inline-flex min-h-11 items-center font-medium text-accent"
      >
        {t.backToLogin}
      </Link>
    </Frame>
  );
}
