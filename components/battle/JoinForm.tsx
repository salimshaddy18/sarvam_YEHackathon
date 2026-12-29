"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { join } from "@/app/(app)/battle/actions";
import { Button, buttonStyle } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import css from "./arena.module.css";

const joinSteadily = steady(join, () => ({ error: "failed" }));

/** Type a code, or just agree when a friend's link already has it. */
export function JoinForm({ code }: { code?: string }) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(joinSteadily, {});
  const error = state.error && t.errors[state.error];

  // The room is over, so asking again would not help.
  if (code && state.error === "noRoom")
    return (
      <div className="mt-8 text-center">
        <p role="alert">{error}</p>
        <Link href="/battle" className={`mt-6 w-full ${buttonStyle("primary")}`}>
          {t.arena.create}
        </Link>
      </div>
    );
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
    <form action={action} noValidate className="flex">
      <div className="grid min-w-0 flex-1 items-center gap-x-6 gap-y-2 rounded-l-sheet border-4 border-r-0 border-ink bg-surface px-3 py-2 sm:grid-cols-[1fr_auto] sm:px-6 sm:py-4">
        <div className="min-w-0">
          <label htmlFor="code" className="font-serif text-base font-medium sm:text-section">
            {t.joinTitle}
          </label>
          <p
            id="code-note"
            role={error ? "alert" : undefined}
            className={`text-sm ${error ? "text-danger" : "sr-only"}`}
          >
            {error ?? t.codeHint}
          </p>
        </div>
        <div className="relative rounded-control outline-offset-4 has-focus-visible:outline-2 has-focus-visible:outline-accent">
          <div aria-hidden className="grid grid-cols-4 gap-2 sm:grid-cols-[repeat(4,3rem)]">
            {[0, 1, 2, 3].map((place) => (
              <span
                key={place}
                className={`grid h-12 place-items-center rounded-control border-2 bg-paper font-serif text-title font-medium sm:h-14 ${place === code.length ? "border-accent" : "border-muted"}`}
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
        className={`w-24 shrink-0 cursor-pointer rounded-r-sheet border-4 border-ink bg-surface px-1 font-serif font-medium text-balance text-accent sm:w-36 sm:text-book ${css.stub} ${pending ? css.torn : ""}`}
      >
        {pending ? t.joining : t.join}
      </button>
    </form>
  );
}
