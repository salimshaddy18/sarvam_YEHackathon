"use client";

import { useActionState } from "react";
import { forgot, type ForgotState } from "@/app/(join)/actions";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";

const forgotSteadily = steady(forgot, (_, form) => ({
  error: "failed" as const,
  email: String(form.get("email") ?? ""),
}));

/** Asks for the email, then sends a link to choose a new password. */
export function ForgotForm() {
  const { account: t, auth, authErrors } = useI18n().messages;
  const [state, action, pending] = useActionState<ForgotState, FormData>(
    forgotSteadily,
    {},
  );
  return (
    <form action={action} noValidate className="mt-6">
      <TextField
        name="email"
        type="email"
        label={auth.email}
        autoComplete="email"
        defaultValue={state.email}
        error={state.error && authErrors[state.error]}
      />
      <Button disabled={pending} className="mt-6 w-full">
        {pending ? auth.wait : t.sendLink}
      </Button>
      <p role="status" className="not-empty:mt-4">
        {!pending && state.sent && t.linkSent}
      </p>
    </form>
  );
}
