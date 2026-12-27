"use client";

import { useActionState } from "react";
import { solo } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { answerWays } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";

const option =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line bg-surface px-4 py-2 has-checked:border-accent";

/** Starts any game at once, against your own best score. */
export function SoloForm() {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(solo, {});
  return (
    <form action={action} className="mt-12 lg:mt-8">
      <h2 className="font-serif text-section font-medium">{t.soloTitle}</h2>
      <p className="mt-2 text-muted">{t.soloAbout}</p>
      <fieldset className="mt-4 grid gap-2">
        <legend className="sr-only">{t.soloTitle}</legend>
        {([...answerWays, "topic"] as const).map((way) => (
          <label key={way} className={option}>
            <input
              type="radio"
              name="way"
              value={way}
              defaultChecked={way === "pick"}
              className="size-4 shrink-0 accent-accent"
            />
            <span className="min-w-0">
              <span className="block font-medium">
                {way === "topic" ? t.games[way].name : `${t.games.scribble.name} · ${t[way]}`}
              </span>
              <span className="block text-sm text-muted">{t.solo[way]}</span>
            </span>
          </label>
        ))}
      </fieldset>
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
