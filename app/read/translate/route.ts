import { sarvamLanguages } from "@/components/reading/speech";
import { callSarvam, fail, sarvamKey } from "../sarvam";

/** Translation with Sarvam's Mayura model, which works out the source itself. */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;

  const { text, language } = await request.json().catch(() => ({}));
  if (typeof text !== "string" || !text.trim() || text.length > 1000)
    return fail("bad-text", 400);
  if (!Object.values<string>(sarvamLanguages).includes(language))
    return fail("bad-language", 400);

  const result = await callSarvam<{ translated_text?: string }>(
    "translate",
    key,
    {
      input: text,
      source_language_code: "auto",
      target_language_code: language,
      model: "mayura:v1",
    },
  );
  if (!result?.translated_text) return fail("sarvam", 502);
  return Response.json({ translation: result.translated_text });
}
