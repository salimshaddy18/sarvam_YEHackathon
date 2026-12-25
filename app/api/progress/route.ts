import { setPlace } from "@/lib/progress";
import { getUser } from "@/lib/session";

/**
 * Saves the place while someone reads. The reader uses this instead of an
 * action because it still arrives when the tab is being closed.
 */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const body = await request.json().catch(() => null);
  const saved =
    typeof body?.slug === "string" &&
    (await setPlace(user, body.slug, {
      page: body.page,
      paragraph: body.paragraph,
    }));
  return new Response(null, { status: saved ? 204 : 400 });
}
