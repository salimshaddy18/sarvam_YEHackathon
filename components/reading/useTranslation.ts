"use client";

import { useState } from "react";
import type { Language } from "@/lib/i18n/languages";
import { ask } from "./sarvam-client";
import { chunks, sarvamLanguages } from "./speech";

/** Translates a few pieces of text into one language at a time. */
export function useTranslation() {
  const [done, setDone] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<
    "" | "translationNotSetUp" | "translationFailed"
  >("");

  const translate = async (texts: string[], language: Language) => {
    setBusy(true);
    setProblem("");
    setDone({});
    const one = async (text: string) => {
      const parts: string[] = [];
      for (const part of chunks(text, 1000)) {
        const { translation } = await ask<{ translation: string }>(
          "/read/translate",
          { text: part, language: sarvamLanguages[language] },
        );
        parts.push(translation);
      }
      return [text, parts.join(" ")] as const;
    };
    try {
      setDone(Object.fromEntries(await Promise.all(texts.map(one))));
    } catch (error) {
      setProblem(
        error instanceof Error && error.message === "no-key"
          ? "translationNotSetUp"
          : "translationFailed",
      );
    }
    setBusy(false);
  };

  return { done, busy, problem, translate };
}
