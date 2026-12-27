"use client";

import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import css from "./fun.module.css";

/** Which round this is. The last one counts double. */
export function RoundCount({ number, of }: { number: number; of: number }) {
  const t = useI18n().messages.battle;
  return (
    <>
      <div aria-hidden className="mx-auto mb-4 flex max-w-40 gap-1">
        {Array.from({ length: of }, (_, index) => (
          <span
            key={index}
            className={`h-1 flex-1 rounded-full ${index < number ? "bg-accent" : "bg-line"}`}
          />
        ))}
      </div>
      <p className="text-sm text-muted">
        {fill(t.roundOf, { round: number, rounds: of })}
      </p>
      {number === of && (
        <p className={`mt-2 ${css.stamp}`}>
          <span className="inline-block -rotate-2 bg-highlight px-3 py-1 font-serif text-section font-medium text-ink">
            {t.double}
          </span>
        </p>
      )}
    </>
  );
}
