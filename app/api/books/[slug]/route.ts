import { getBookText } from "@/lib/books/text";
import { getUser } from "@/lib/session";

/** The whole text, so the reader can count how many pages it fills. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/books/[slug]">,
) {
  if (!(await getUser())) return new Response(null, { status: 401 });
  const text = await getBookText((await params).slug);
  if (!text) return new Response(null, { status: 404 });
  return Response.json(text.paragraphs, {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}
