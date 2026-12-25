"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { authenticate, type AuthState } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

type Mode = "signup" | "login";

const modes: { id: Mode; label: string }[] = [
  { id: "signup", label: "Sign up" },
  { id: "login", label: "Log in" },
];

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>("signup");
  const [showPassword, setShowPassword] = useState(false);
  const [state, action, pending] = useActionState<AuthState, FormData>(
    authenticate,
    {},
  );
  const form = useRef<HTMLFormElement>(null);

  // Hide messages that belong to the other tab.
  const current =
    state.intent === mode || state.intent === "guest" ? state : {};
  const { errors, message } = current;
  const values = state.values;

  useEffect(() => {
    if (state.errors)
      form.current
        ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
        ?.focus();
  }, [state]);

  return (
    <div className="w-full">
      <div
        role="group"
        aria-label="Sign up or log in"
        className="relative grid grid-cols-2 border-b border-line"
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

      <form ref={form} action={action} noValidate className="mt-8">
        <div key={mode} className="rise">
          <h2 className="font-serif text-section font-medium">
            {mode === "signup" ? "Start your first chapter" : "Welcome back"}
          </h2>
          <div className="mt-6 grid gap-4">
            {mode === "signup" ? (
              <>
                <TextField
                  name="username"
                  label="Username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  defaultValue={values?.username}
                  error={errors?.username}
                />
                <TextField
                  name="email"
                  type="email"
                  label="Email"
                  autoComplete="email"
                  defaultValue={values?.email}
                  error={errors?.email}
                />
              </>
            ) : (
              <TextField
                name="identifier"
                label="Email or username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                defaultValue={values?.identifier}
                error={errors?.identifier}
              />
            )}
            <TextField
              name="password"
              type={showPassword ? "text" : "password"}
              label="Password"
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              hint={mode === "signup" ? "At least 8 characters" : undefined}
              error={errors?.password}
              action={
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="h-12 min-w-16 cursor-pointer text-sm font-medium text-accent"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              }
            />
            {mode === "signup" && (
              <fieldset>
                <legend className="text-sm font-medium">I am a</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {["reader", "author"].map((role) => (
                    <label
                      key={role}
                      className="flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line px-4 capitalize has-checked:border-accent"
                    >
                      <input
                        type="radio"
                        name="role"
                        value={role}
                        defaultChecked={(values?.role ?? "reader") === role}
                        className="size-4 accent-accent"
                      />
                      {role}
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
          {mode === "signup" ? "Create account" : "Log in"}
        </Button>
        <Button
          variant="quiet"
          name="intent"
          value="guest"
          disabled={pending}
          className="mt-2 w-full"
        >
          Continue as guest
        </Button>
        <p role="status" className="mt-4 min-h-12 text-sm">
          {pending ? "One moment…" : message}
        </p>
      </form>
    </div>
  );
}
