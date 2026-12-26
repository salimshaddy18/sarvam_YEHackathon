"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useVoice } from "@/components/library/useVoice";
import { Button } from "@/components/ui/Button";
import type { BookText } from "@/lib/books/text";
import { useI18n } from "@/lib/i18n/client";
import type { Language } from "@/lib/i18n/languages";
import { ask } from "./sarvam-client";

/** The chapter they are in, or the one before it, in a few sentences. */
export function ChapterSummary({
  slug,
  chapters,
  current,
  textLanguage,
}: {
  slug: string;
  chapters: BookText["chapters"];
  current: number;
  /** The language the book is written in. */
  textLanguage: Language;
}) {
  const { language, messages } = useI18n();
  const t = messages.reader;
  const [index, setIndex] = useState(current);

  return (
    <>
      {current > 0 && (
        <div role="group" className="mb-6 grid grid-cols-2 gap-2">
          {[current - 1, current].map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={index === choice}
              onClick={() => setIndex(choice)}
              className="min-h-11 cursor-pointer rounded-control border border-line px-3 py-2 text-sm font-medium text-muted aria-pressed:border-accent aria-pressed:text-accent"
            >
              {choice === current ? t.thisChapter : t.chapterBefore}
            </button>
          ))}
        </div>
      )}
      <p
        lang={textLanguage}
        className="font-serif text-[18px] font-medium break-words"
      >
        {chapters[index].title}
      </p>
      <Summary
        key={`${index} ${language}`}
        path={`/api/books/${slug}/chapters/${index}/summary`}
      />
    </>
  );
}

function Summary({ path }: { path: string }) {
  const { language, messages } = useI18n();
  const t = messages.reader;
  /** Undefined while we look, null when nobody has asked for it yet. */
  const [text, setText] = useState<string | null>();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const voice = useVoice();

  useEffect(() => {
    let gone = false;
    fetch(`${path}?language=${language}`)
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((answer) => {
        if (!gone) setText(answer?.summary ?? null);
      });
    return () => {
      gone = true;
    };
  }, [path, language]);

  async function make() {
    setState("busy");
    try {
      setText((await ask<{ summary: string }>(path, { language })).summary);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  if (text === undefined) return null;
  if (text === null)
    return (
      <>
        <p className="mt-2 text-muted">{t.summaryHint}</p>
        <Button
          type="button"
          className="mt-4"
          disabled={state === "busy"}
          onClick={make}
        >
          {state === "busy" ? t.summing : t.sumUp}
        </Button>
        <p role="status" className="mt-2 text-danger">
          {state === "failed" && t.summaryFailed}
        </p>
      </>
    );

  const Icon = voice.state === "idle" ? Volume2 : Square;
  return (
    <>
      <p className="mt-2 font-serif text-[18px] leading-8 break-words whitespace-pre-line">
        {text}
      </p>
      <button
        type="button"
        onClick={() =>
          voice.toggle(`${path} ${language}`, () =>
            ask<{ audio: string }>(`${path}/voice`, { language }),
          )
        }
        className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 font-medium text-accent"
      >
        <Icon aria-hidden size={20} strokeWidth={1.5} />
        {voice.state === "idle"
          ? messages.author.hear
          : voice.state === "loading"
            ? messages.marks.preparingVoice
            : messages.marks.stopListening}
      </button>
      <p role="status" className="text-sm text-danger">
        {voice.failed && messages.author.hearFailed}
      </p>
      <p className="mt-2 text-sm text-muted">{t.summaryByAi}</p>
    </>
  );
}
