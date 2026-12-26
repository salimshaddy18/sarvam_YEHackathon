import { sarvamLanguages } from "@/components/reading/speech";
import { moodOf, moods } from "@/components/reading/voices";
import { isLanguage } from "@/lib/i18n/languages";
import { callSarvam, fail, sarvamKey } from "../sarvam";

/**
 * Reads a passage of a book aloud: Sarvam's Mayura model puts it in the
 * listener's language, and Bulbul speaks it in a voice that suits the book.
 */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;

  const { text, language, book } = await request.json().catch(() => ({}));
  if (typeof text !== "string" || !text.trim() || text.length > 1000)
    return fail("bad-text", 400);
  if (!isLanguage(language)) return fail("bad-language", 400);

  // The books are in English, so any other language is translated first.
  let words = text;
  if (language !== "en") {
    const result = await callSarvam<{ translated_text?: string }>(
      "translate",
      key,
      {
        input: text,
        source_language_code: "en-IN",
        target_language_code: sarvamLanguages[language],
        model: "mayura:v1",
        // The colloquial modes leave English words in, which sounds wrong.
        mode: "formal",
      },
    );
    if (!result?.translated_text) return fail("sarvam", 502);
    words = result.translated_text;
  }

  const { pace, temperature, voices } = moods[moodOf(String(book))];
  const result = await callSarvam<{ audios?: string[] }>("text-to-speech", key, {
    text: words,
    language_code: sarvamLanguages[language],
    model: "bulbul:v4-flash",
    speaker: voices[language],
    pace,
    temperature,
    output_audio_codec: "mp3",
  });
  if (!result?.audios?.[0]) return fail("sarvam", 502);
  return Response.json({ audio: result.audios[0] });
}
