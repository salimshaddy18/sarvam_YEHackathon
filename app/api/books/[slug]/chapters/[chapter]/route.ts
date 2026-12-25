import { getBookText, getChapter } from "@/lib/books/text";
import { getUser } from "@/lib/session";

/** One chapter, so the reader can fetch the next before it is needed. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/books/[slug]/chapters/[chapter]">,
) {
  if (!(await getUser())) return new Response(null, { status: 401 });
  const { slug, chapter } = await params;
  const text = await getBookText(slug);
  const found = text && getChapter(text, Number(chapter));
  if (!found) return new Response(null, { status: 404 });
  return Response.json(found, {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}
