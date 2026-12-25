/**
 * Voice to text with Sarvam's Saaras model. The key stays on the server.
 * TODO: call `transcribe` from lib/sarvam/ once it exists.
 */
const maxBytes = 2 * 1024 * 1024; // Far more than 30 seconds of speech.

const fail = (problem: string, status: number) =>
  Response.json({ problem }, { status });

export async function POST(request: Request) {
  // Only our own pages may spend our credits from a browser.
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host"))
    return fail("forbidden", 403);

  const key = process.env.SARVAM_API_KEY;
  if (!key) return fail("no-key", 503);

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

  try {
    const response = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: { "api-subscription-key": key },
      body,
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      console.error("Sarvam speech-to-text failed:", response.status);
      return fail("sarvam", 502);
    }
    const result = (await response.json()) as { transcript?: string };
    return Response.json({ transcript: result.transcript ?? "" });
  } catch {
    return fail("sarvam", 502);
  }
}
