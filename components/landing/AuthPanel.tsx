"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { authenticate, type AuthState } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";

type Mode = "signup" | "login";

/** Keeps what they typed when the connection drops. */
const authenticateSteadily = steady(authenticate, (_, form) => {
  const text = (name: string) => String(form.get(name) ?? "");
  return {
    intent: text("intent") as Mode | "guest",
    problem: "failed",
    values: {
      identifier: text("identifier"),
      username: text("username"),
      email: text("email"),
      role: text("role"),
    },
  };
});

/** `known` is for a browser that has logged in before. */
export function AuthPanel({ known }: { known: boolean }) {
  const { messages } = useI18n();
  const t = messages.auth;
  const modes: { id: Mode; label: string }[] = [
    { id: "signup", label: t.signUp },
    { id: "login", label: t.logIn },
  ];
  const [mode, setMode] = useState<Mode>(known ? "login" : "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [state, action, pending] = useActionState<AuthState, FormData>(
    authenticateSteadily,
    {},
  );
  const form = useRef<HTMLFormElement>(null);

  // Hide messages that belong to the other tab.
  const current =
    state.intent === mode || state.intent === "guest" ? state : {};
  const { errors, confirm, problem } = current;
  const errorText = (field: keyof NonNullable<typeof errors>) =>
    errors?.[field] && messages.authErrors[errors[field]];
  const values = state.values;

  useEffect(() => {
    if (state.errors)
      form.current
        ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
        ?.focus();
  }, [state]);

  return (
    <div className="w-full">
      <h2
        key={mode}
        className="rise font-serif text-title font-medium text-balance"
      >
        {mode === "signup" ? t.startTitle : t.welcomeBack}
      </h2>
      <div
        role="group"
        aria-label={t.choose}
        className="relative mt-6 grid grid-cols-2 border-b border-line"
      >
        {modes.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={`min-h-12 cursor-pointer font-medium ${mode === id ? "text-accent" : "text-muted"}`}
          >
            {label}
          </button>
        ))}
        <span
          aria-hidden
          className={`absolute bottom-[-1px] left-0 h-[2px] w-1/2 bg-accent transition-transform duration-(--base) ease-glide ${mode === "login" ? "translate-x-full" : ""}`}
        />
      </div>

      <form ref={form} action={action} noValidate className="mt-6">
        <div key={mode} className="rise">
          <div className="grid gap-4">
            {mode === "signup" ? (
              <>
                <TextField
                  name="username"
                  label={t.username}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  defaultValue={values?.username}
                  error={errorText("username")}
                />
                <TextField
                  name="email"
                  type="email"
                  label={t.email}
                  autoComplete="email"
                  defaultValue={values?.email}
                  error={errorText("email")}
                />
              </>
            ) : (
              <TextField
                name="identifier"
                label={t.email}
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                defaultValue={values?.identifier}
                error={errorText("identifier")}
              />
            )}
            <TextField
              name="password"
              type={showPassword ? "text" : "password"}
              label={t.password}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              hint={mode === "signup" ? t.passwordHint : undefined}
              error={errorText("password")}
              action={
                <button
                  type="button"
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="h-12 min-w-16 cursor-pointer px-2 text-sm font-medium text-accent"
                >
                  {showPassword ? t.hide : t.show}
                </button>
              }
            />
            {mode === "signup" && (
              <fieldset>
                <legend className="text-sm font-medium">{t.iAmA}</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(["reader", "author"] as const).map((role) => (
                    <label
                      key={role}
                      className="flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line px-4 has-checked:border-accent"
                    >
                      <input
                        type="radio"
                        name="role"
                        value={role}
                        defaultChecked={(values?.role ?? "reader") === role}
                        className="size-4 accent-accent"
                      />
                      {t[role]}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </div>

        <Button
          name="intent"
          value={mode}
          disabled={pending}
          className="mt-6 w-full"
        >
          {mode === "signup" ? t.createAccount : t.logIn}
        </Button>
        <Button
          variant="quiet"
          name="intent"
          value="guest"
          disabled={pending}
          className="mt-2 w-full"
        >
          {t.guest}
        </Button>
        <p role="status" className="mt-4 min-h-12 text-sm">
          {pending
            ? t.wait
            : confirm
              ? t.confirmEmail
              : problem && messages.authErrors[problem]}
        </p>
      </form>
    </div>
  );
}
