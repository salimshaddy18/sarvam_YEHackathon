import { fail, sarvamKey } from "@/app/read/sarvam";
import { getSummaryVoice } from "@/lib/books/summaries";
import { isLanguage } from "@/lib/i18n/languages";

/** The summary read aloud: the saved recording, or a new one saved for everyone. */
export async function POST(
  request: Request,
  {
    params,
  }: RouteContext<"/api/books/[slug]/chapters/[chapter]/summary/voice">,
) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;
  const { slug, chapter } = await params;
  const { language } = await request.json().catch(() => ({}));
  if (!isLanguage(language)) return fail("bad-language", 400);
  const audio = await getSummaryVoice(
    { slug, chapter: Number(chapter), language },
    key,
  );
  return audio ? Response.json({ audio }) : fail("sarvam", 502);
}
