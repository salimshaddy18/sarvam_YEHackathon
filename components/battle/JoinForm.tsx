"use client";

import { useActionState, useState } from "react";
import { join } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import css from "./arena.module.css";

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

  return <Ticket action={action} pending={pending} error={error} />;
}

/** A ticket with four boxes for the code. Its stub tears off when you join. */
function Ticket({
  action,
  pending,
  error,
}: {
  action: (form: FormData) => void;
  pending: boolean;
  error?: string;
}) {
  const t = useI18n().messages.battle;
  const [code, setCode] = useState("");
  return (
    <section>
      <h2 className="font-serif text-title font-medium">{t.joinTitle}</h2>
      <form action={action} noValidate className="mt-6 flex">
        <div className="min-w-0 flex-1 rounded-l-sheet border-2 border-r-0 border-muted bg-surface p-3 lg:p-6">
          <label htmlFor="code" className="font-medium">
            {t.code}
          </label>
          <div className="relative mt-2 rounded-control outline-offset-4 has-focus-visible:outline-2 has-focus-visible:outline-accent">
            <div aria-hidden className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((place) => (
                <span
                  key={place}
                  className={`grid h-16 place-items-center rounded-control border-2 bg-paper font-serif text-title font-medium ${place === code.length ? "border-accent" : "border-line"}`}
                >
                  {code[place]}
                </span>
              ))}
            </div>
            {/* One real field on top, so pasting and screen readers just work. */}
            <input
              id="code"
              name="code"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4))
              }
              aria-invalid={error ? true : undefined}
              aria-describedby="code-note"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="absolute inset-0 size-full cursor-text opacity-0"
            />
          </div>
        </div>
        <button
          disabled={pending}
          className={`w-28 shrink-0 cursor-pointer rounded-r-sheet border-2 border-muted bg-surface px-1 font-serif text-accent text-sm font-medium text-balance sm:text-base lg:w-32 lg:text-section ${css.stub} ${pending ? css.torn : ""}`}
        >
          {pending ? t.joining : t.join}
        </button>
      </form>
      <p
        id="code-note"
        role={error ? "alert" : undefined}
        className={`mt-2 text-sm ${error ? "text-danger" : "text-muted"}`}
      >
        {error ?? t.codeHint}
      </p>
    </section>
  );
}
