import { sarvamLanguages } from "@/components/reading/speech";
import { isMood, moods } from "@/components/reading/voices";
import { isLanguage } from "@/lib/i18n/languages";
import { callSarvam, fail, sarvamKey } from "../sarvam";

/**
 * Reads a passage of a book aloud: Sarvam's Mayura model puts it in the
 * listener's language, and Bulbul speaks it in a voice that suits the book. Reviews
 * are read here too.
 */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;

  const { text, language, from, mood } = await request.json().catch(() => ({}));
  if (typeof text !== "string" || !text.trim() || text.length > 1000)
    return fail("bad-text", 400);
  if (!isLanguage(language) || !isLanguage(from))
    return fail("bad-language", 400);
  if (!isMood(mood)) return fail("bad-mood", 400);

  // Translated first, unless the book is already in the listener's language.
  let words = text;
  if (language !== from) {
    const result = await callSarvam<{ translated_text?: string }>(
      "translate",
      key,
      {
        input: text,
        source_language_code: sarvamLanguages[from],
        target_language_code: sarvamLanguages[language],
        model: "mayura:v1",
        // The colloquial modes leave English words in, which sounds wrong.
        mode: "formal",
      },
    );
    if (!result?.translated_text) return fail("sarvam", 502);
    words = result.translated_text;
  }

  const { pace, temperature, voices } = moods[mood];
  const result = await callSarvam<{ audios?: string[] }>(
    "text-to-speech",
    key,
    {
      text: words,
      language_code: sarvamLanguages[language],
      model: "bulbul:v4-flash",
      speaker: voices[language],
      pace,
      temperature,
      output_audio_codec: "mp3",
    },
  );
  if (!result?.audios?.[0]) return fail("sarvam", 502);
  return Response.json({ audio: result.audios[0] });
}
