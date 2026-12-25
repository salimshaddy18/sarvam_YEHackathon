import type { ReactNode } from "react";
import { getMessages } from "@/lib/i18n/server";
import { PageTransition } from "./PageTransition";

/** Holds a tab's place until its owner builds it. */
export async function ComingSoon({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  const { common } = await getMessages();
  return (
    <PageTransition>
      <main className="mx-auto max-w-[560px] px-6 py-16 text-center">
        <p className="text-sm text-muted">{common.comingSoon}</p>
        <h1 className="mt-2 font-serif text-title font-medium">{title}</h1>
        <p className="mt-4 text-muted">{text}</p>
        {children}
      </main>
    </PageTransition>
  );
}
