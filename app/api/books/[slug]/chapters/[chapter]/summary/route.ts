import { fail, sarvamKey } from "@/app/read/sarvam";
import { getSummary, makeSummary } from "@/lib/books/summaries";
import { isLanguage } from "@/lib/i18n/languages";
import { getUser } from "@/lib/session";

type Context = RouteContext<"/api/books/[slug]/chapters/[chapter]/summary">;

/** The summary if someone has asked for it before. This never makes one. */
export async function GET(request: Request, { params }: Context) {
  if (!(await getUser())) return fail("forbidden", 401);
  const { slug, chapter } = await params;
  const language = new URL(request.url).searchParams.get("language");
  if (!isLanguage(language)) return fail("bad-language", 400);
  return Response.json({
    summary: await getSummary({ slug, chapter: Number(chapter), language }),
  });
}

/** Makes the summary, and saves it for everyone. */
export async function POST(request: Request, { params }: Context) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;
  const { slug, chapter } = await params;
  const { language } = await request.json().catch(() => ({}));
  if (!isLanguage(language)) return fail("bad-language", 400);
  const summary = await makeSummary(
    { slug, chapter: Number(chapter), language },
    key,
  );
  return summary ? Response.json({ summary }) : fail("sarvam", 502);
}
