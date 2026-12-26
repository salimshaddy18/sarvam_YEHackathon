"use client";

import { Check, Search, Star, Timer } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** How to earn more, in a few short lines. */
export function Rules({ typing }: { typing: boolean }) {
  const t = useI18n().messages.battle;
  const hint = fill(t.pickHint, { right: 10, wrong: 5 });
  const rules = [
    ...(typing ? [] : ([[Search, hint]] as const)),
    [Timer, t.rules.quick],
    ...(typing ? [] : ([[Check, t.rules.perfect]] as const)),
    [Star, t.rules.last],
  ] as const;
  return (
    <section className="mt-8">
      <h2 className="text-sm font-medium">{t.howToScore}</h2>
      <ul className="mt-2 grid gap-2">
        {rules.map(([Icon, text]) => (
          <li key={text} className="flex items-start gap-3">
            <Icon
              aria-hidden
              size={20}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-accent"
            />
            <span className="min-w-0">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
