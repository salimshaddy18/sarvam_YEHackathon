"use client";

import { Languages } from "lucide-react";
import { useTransition } from "react";
import { setLanguage } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";
import { languages } from "@/lib/i18n/languages";

export function LanguagePicker() {
  const { language, messages } = useI18n();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative inline-flex items-center text-sm font-medium">
      <Languages
        aria-hidden
        size={20}
        strokeWidth={1.5}
        className="pointer-events-none absolute left-3 text-muted"
      />
      <span className="sr-only">{messages.common.language}</span>
      <select
        key={language}
        defaultValue={language}
        disabled={pending}
        onChange={(event) => {
          const picked = event.target.value;
          startTransition(() => setLanguage(picked));
        }}
        className="h-11 cursor-pointer rounded-control border border-line bg-surface pr-2 pl-10 text-ink disabled:opacity-60"
      >
        {Object.entries(languages).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
