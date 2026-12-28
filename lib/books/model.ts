import "server-only";
import { callSarvam } from "@/app/read/sarvam";
import type { Language } from "@/lib/i18n/languages";

/** What to call each language when we ask the model for it. */
export const languageNames: Record<Language, string> = {
  en: "English",
  hi: "Hindi",
  mr: "Marathi",
  ta: "Tamil",
  bn: "Bengali",
  te: "Telugu",
  gu: "Gujarati",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
};

/**
 * Asks Sarvam's large model. Null when it did not answer in full. It answers at
 * once instead of thinking first: that is ten times faster, and on a long
 * chapter the thinking left no room for the answer.
 */
export async function askModel(key: string, task: string, text: string) {
  const result = await callSarvam<{
    choices?: { finish_reason?: string; message?: { content?: string } }[];
  }>("v1/chat/completions", key, {
    model: "sarvam-105b",
    temperature: 0.2,
    max_tokens: 3000,
    reasoning_effort: null,
    messages: [
      { role: "system", content: task },
      { role: "user", content: text },
    ],
  });
  const choice = result?.choices?.[0];
  const answer = choice?.message?.content?.trim();
  // Better none than half of one, as answers are saved for good.
  return answer && answer.length <= 4000 && choice?.finish_reason === "stop"
    ? answer
    : null;
}
