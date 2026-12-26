"use client";

import { useActionState } from "react";
import { join } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useI18n } from "@/lib/i18n/client";

/** Type a code, or just agree when a friend's link already has it. */
export function JoinForm({ code }: { code?: string }) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(join, {});
  const error = state.error && t.errors[state.error];

  if (code)
    return (
      <form action={action} className="mt-8 text-center">
        <input type="hidden" name="code" value={code} />
        <p className="font-serif text-title font-medium tracking-[0.2em]">
          {code}
        </p>
        <Button disabled={pending} className="mt-8 w-full">
          {pending ? t.joining : t.join}
        </Button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}
      </form>
    );

  return (
    <form action={action} noValidate className="mt-12 lg:mt-8">
      <h2 className="font-serif text-section font-medium">{t.joinTitle}</h2>
      <div className="mt-4">
        <TextField
          name="code"
          label={t.code}
          hint={t.codeHint}
          error={error}
          defaultValue={state.code}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={8}
        />
      </div>
      <Button variant="quiet" disabled={pending} className="mt-4 w-full">
        {pending ? t.joining : t.join}
      </Button>
    </form>
  );
}
