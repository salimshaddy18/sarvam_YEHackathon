import { callSarvam, fail, sarvamKey } from "../sarvam";

/**
 * Voice to text with Sarvam's Saaras model.
 */
const maxBytes = 2 * 1024 * 1024; // Far more than 30 seconds of speech.

export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;

  if (Number(request.headers.get("content-length")) > maxBytes)
    return fail("too-long", 413);
  const audio = (await request.formData().catch(() => null))?.get("audio");
  if (!(audio instanceof File) || audio.size === 0 || audio.size > maxBytes)
    return fail("bad-audio", 400);

  // Sarvam wants the plain type, without ";codecs=…".
  const type = audio.type.split(";")[0];
  const body = new FormData();
  body.set(
    "file",
    new File([audio], `note.${type.split("/")[1] || "webm"}`, { type }),
  );
  body.set("model", "saaras:v4");
  body.set("mode", "transcribe");
  body.set("language_code", "unknown");

  const result = await callSarvam<{ transcript?: string }>(
    "speech-to-text",
    key,
    body,
  );
  if (!result) return fail("sarvam", 502);
  return Response.json({ transcript: result.transcript ?? "" });
}
