import { fail, sarvamKey } from "@/app/read/sarvam";
import { transcribe } from "@/lib/sarvam";

const maxBytes = 2 * 1024 * 1024; // Far more than 30 seconds of speech.

/** What a reader said aloud to the book. Empty when nobody spoke. */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;
  if (Number(request.headers.get("content-length")) > maxBytes)
    return fail("too-long", 413);
  const audio = (await request.formData().catch(() => null))?.get("audio");
  if (!(audio instanceof File) || audio.size === 0 || audio.size > maxBytes)
    return fail("bad-audio", 400);
  const heard = await transcribe(audio);
  return heard === null ? fail("sarvam", 502) : Response.json({ heard });
}
