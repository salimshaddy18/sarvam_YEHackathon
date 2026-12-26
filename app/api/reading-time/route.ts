import { getBookText } from "@/lib/books/text";
import { addReadingTime } from "@/lib/habit-store";
import { getUser } from "@/lib/session";

/** Counts reading time. It still arrives when the tab is being closed. */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const { slug, seconds } = await request.json().catch(() => ({}));
  const saved =
    typeof slug === "string" &&
    Number.isInteger(seconds) &&
    seconds >= 1 &&
    seconds <= 120 &&
    (await getBookText(slug)) !== null &&
    (await addReadingTime(user, slug, seconds));
  return new Response(null, { status: saved ? 204 : 400 });
}
