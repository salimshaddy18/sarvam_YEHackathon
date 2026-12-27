import "server-only";
import type { Language } from "@/lib/i18n/languages";
import { translate } from "@/lib/sarvam";

// Kept while the server runs, as a waiting page reloads every few seconds.
const known = new Map<string, string>();

/** The quiz and key points are written in English. Falls back to English. */
export async function inLanguage(text: string, language: Language) {
  if (language === "en") return text;
  const key = `${language}|${text}`;
  const saved = known.get(key);
  if (saved) return saved;
  const made = await translate(text, language);
  if (made) known.set(key, made);
  return made ?? text;
}
