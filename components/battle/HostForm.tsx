"use client";

import { useActionState } from "react";
import { host } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { games } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";

/** Pick a game and open a room for it. */
export function HostForm() {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(host, {});

  return (
    <form action={action} className="mt-8">
      <fieldset>
        <legend className="font-serif text-section font-medium">
          {t.hostTitle}
        </legend>
        <div className="mt-4 grid gap-2">
          {games.map((game, index) => (
            <label
              key={game}
              className="flex cursor-pointer items-start gap-4 rounded-control border border-line p-4 has-checked:border-accent"
            >
              <input
                type="radio"
                name="game"
                value={game}
                defaultChecked={index === 0}
                className="mt-1 size-4 shrink-0 accent-accent"
              />
              <span>
                <span className="block font-medium">{t.games[game].name}</span>
                <span className="mt-1 block text-sm text-muted">
                  {t.games[game].about}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button disabled={pending} className="mt-6 w-full">
        {pending ? t.opening : t.create}
      </Button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
    </form>
  );
}
