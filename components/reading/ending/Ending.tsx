"use client";

import { useState, useTransition } from "react";
import { saveEnding, writeEnding } from "@/app/(app)/read/ending/[slug]/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import type { Language } from "@/lib/i18n/languages";
import { ListenButton } from "../ListenButton";
import type { BookMood } from "../voices";
import { WishBox } from "./WishBox";

/** Three questions, then the reader's own version of the book. */
export function Ending({ slug, mood }: { slug: string; mood: BookMood }) {
  const { messages } = useI18n();
  const t = messages.ending;
  const [answers, setAnswers] = useState(["", "", ""]);
  const [made, setMade] = useState<{ story: string; language: Language }>();
  const [note, setNote] = useState<
    "writeFailed" | "saveFailed" | "needAccount" | "saved" | null
  >(null);
  const [writing, write] = useTransition();
  const [saving, save] = useTransition();
  const empty = !answers.some((answer) => answer.trim());

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setNote(null);
        write(async () => {
          const next = await steady(writeEnding, () => "writeFailed" as const)(slug, answers);
          if (typeof next === "string") setNote(next);
          else setMade(next);
        });
      }}
    >
      {[t.howEnd, t.whatChange, t.whereDifferent].map((label, i) => (
        <WishBox
          key={label}
          label={label}
          value={answers[i]}
          onChange={(change) =>
            setAnswers((now) => now.with(i, change(now[i])))
          }
        />
      ))}
      <Button
        className="mt-4 w-full"
        variant={made ? "quiet" : "primary"}
        disabled={writing || empty}
      >
        {writing ? t.writing : made ? t.again : t.write}
      </Button>
      <p role="status" className="mt-2 text-danger">
        {note === "writeFailed" && t.writeFailed}
      </p>

      {made && (
        <section className="mt-8">
          <h2 className="font-serif text-section font-medium">
            {t.yourVersion}
          </h2>
          <p
            lang={made.language}
            className="mt-2 font-serif text-[18px] leading-8 break-words whitespace-pre-line"
          >
            {made.story}
          </p>
          <ListenButton
            key={made.story}
            mood={mood}
            from={made.language}
            page={1}
            last={1}
            textOf={async () => made.story}
            shows={() => true}
            show={() => {}}
          />
          <p className="mt-2 text-sm text-muted">{t.byAi}</p>
          <Button
            type="button"
            className="mt-4 w-full"
            disabled={saving || writing || note === "saved"}
            onClick={() =>
              save(async () =>
                setNote(
                  await steady(saveEnding, () => "saveFailed" as const)(
                    slug,
                    made.language,
                    answers.filter((answer) => answer.trim()).join("\n"),
                    made.story,
                  ),
                ),
              )
            }
          >
            {note === "saved" ? t.saved : t.save}
          </Button>
          <p role="status" className="mt-2 text-danger">
            {(note === "saveFailed" || note === "needAccount") && t[note]}
          </p>
        </section>
      )}
    </form>
  );
}
