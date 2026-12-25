import { callSarvam, fail, sarvamKey } from "../sarvam";

/** Text to voice with Sarvam's Bulbul model. */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;

  const { text } = await request.json().catch(() => ({}));
  if (typeof text !== "string" || !text.trim() || text.length > 2500)
    return fail("bad-text", 400);

  const result = await callSarvam<{ audios?: string[] }>("text-to-speech", key, {
    text,
    language_code: "en-IN",
    model: "bulbul:v3",
    speaker: "priya",
    output_audio_codec: "mp3",
  });
  if (!result?.audios?.[0]) return fail("sarvam", 502);
  return Response.json({ audio: result.audios[0] });
}
