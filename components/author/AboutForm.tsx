"use client";

import { useState, useTransition } from "react";
import { saveAbout } from "@/app/(app)/author/desk/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

/** A few words an author writes about themselves. */
export function AboutForm({ about }: { about: string }) {
  const t = useI18n().messages.author;
  const [text, setText] = useState(about);
  const [status, setStatus] = useState<"" | "saved" | "notSaved">("");
  const [saving, startSaving] = useTransition();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startSaving(async () => {
          const saved = await saveAbout(text).catch(() => false);
          setStatus(saved ? "saved" : "notSaved");
        });
      }}
    >
      <label htmlFor="about" className="font-serif text-section font-medium">
        {t.introduce}
      </label>
      <p id="about-hint" className="mt-1 text-sm text-muted">
        {t.introduceHint}
      </p>
      <textarea
        id="about"
        aria-describedby="about-hint"
        rows={5}
        maxLength={600}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setStatus("");
        }}
        className="mt-2 w-full rounded-control border border-muted bg-surface px-4 py-3"
      />
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <Button variant="quiet" disabled={saving}>
          {t.save}
        </Button>
        <p
          role="status"
          className={`text-sm ${status === "notSaved" ? "text-danger" : "text-muted"}`}
        >
          {status && t[status]}
        </p>
      </div>
    </form>
  );
}
