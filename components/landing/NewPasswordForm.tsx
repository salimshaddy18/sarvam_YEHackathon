"use client";

import { useActionState } from "react";
import { saveNewPassword, type NewPasswordState } from "@/app/(join)/actions";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";

const saveSteadily = steady(saveNewPassword, () => ({
  error: "failed" as const,
}));

export function NewPasswordForm() {
  const { account: t, auth, authErrors } = useI18n().messages;
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(
    saveSteadily,
    {},
  );
  return (
    <form action={action} noValidate className="mt-6">
      <PasswordField
        name="password"
        label={t.passwordNew}
        hint={auth.passwordHint}
        autoComplete="new-password"
        error={state.error && authErrors[state.error]}
      />
      <Button disabled={pending} className="mt-6 w-full">
        {pending ? auth.wait : t.savePassword}
      </Button>
    </form>
  );
}
