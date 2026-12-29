import { fail } from "@/app/read/sarvam";
import { isWork } from "@/lib/books/elsewhere";
import { getReviews } from "@/lib/books/feedback";
import { getLanguage } from "@/lib/i18n/server";
import { getUser } from "@/lib/session";

/** What readers here think of a book that we do not have. */
export async function GET(
  _: Request,
  { params }: RouteContext<"/api/elsewhere/[work]/reviews">,
) {
  const user = await getUser();
  if (!user) return fail("forbidden", 401);
  const { work } = await params;
  if (!isWork(work)) return fail("bad-book", 400);
  const reviews = await getReviews(
    [{ slug: work, authorSlug: "" }],
    await getLanguage(),
  );
  return Response.json({
    username: user.username,
    userId: user.id ?? null,
    others: reviews && reviews.filter((review) => review.by.id !== user.id),
  });
}
