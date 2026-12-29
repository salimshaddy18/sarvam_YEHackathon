"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";
import { Button, buttonStyle } from "./Button";
import { EmptyState } from "./EmptyState";

/** A page that broke. Trying again keeps them where they were. */
export function Trouble({ retry }: { retry: () => void }) {
  const t = useI18n().messages.trouble;
  return (
    <main className="px-6 pt-8 lg:pt-12">
      <EmptyState tall page kind="lamp" title={t.title} text={t.text}>
        <Button type="button" onClick={retry}>
          {t.again}
        </Button>
      </EmptyState>
      <p className="text-center">
        <Link
          href="/library"
          className="inline-flex min-h-11 items-center font-medium text-accent"
        >
          {t.home}
        </Link>
      </p>
    </main>
  );
}

/** An address that leads nowhere. */
export function Lost() {
  const t = useI18n().messages.trouble;
  return (
    <main className="px-6 pt-8 lg:pt-12">
      <EmptyState tall page kind="globe" title={t.lostTitle} text={t.lostText}>
        <Link href="/library" className={buttonStyle("primary")}>
          {t.home}
        </Link>
      </EmptyState>
    </main>
  );
}
