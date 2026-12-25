"use client";

import { useState } from "react";
import { ask } from "./sarvam-client";

/** Translates a few pieces of text into one language at a time. */
export function useTranslation() {
  const [done, setDone] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const translate = async (texts: string[], language: string) => {
    setBusy(true);
    setProblem("");
    setDone({});
    try {
      const results = await Promise.all(
        texts.map(async (text) => {
          const { translation } = await ask<{ translation: string }>(
            "/read/translate",
            { text, language },
          );
          return [text, translation] as const;
        }),
      );
      setDone(Object.fromEntries(results));
    } catch (error) {
      setProblem(
        error instanceof Error && error.message === "no-key"
          ? "Translation is not set up yet."
          : "That could not be translated. Try again.",
      );
    }
    setBusy(false);
  };

  return { done, busy, problem, translate };
}
