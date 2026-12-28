"use client";

import { takeDownBook } from "@/app/(app)/author/desk/actions";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** Asks first, because it cannot be undone. */
export function TakeDown({ slug, title }: { slug: string; title: string }) {
  const t = useI18n().messages.author;
  return (
    <ConfirmButton
      label={t.takeDown}
      text={fill(t.takeDownAsk, { title })}
      keep={t.keep}
      onYes={() => takeDownBook(slug)}
    />
  );
}
