"use client";

import { useActionState } from "react";
import { solo } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

/** Starts a Book Hunt at once, against your own best score. */
export function SoloForm() {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(solo, {});
  return (
    <form action={action} className="mt-12 lg:mt-8">
      <h2 className="font-serif text-section font-medium">{t.soloTitle}</h2>
      <p className="mt-2 text-muted">{t.soloAbout}</p>
      <Button variant="quiet" disabled={pending} className="mt-4 w-full">
        {pending ? t.opening : t.soloStart}
      </Button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
    </form>
  );
}
