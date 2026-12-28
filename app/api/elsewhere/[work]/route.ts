import { fail } from "@/app/read/sarvam";
import { isWork } from "@/lib/books/elsewhere";
import { aboutElsewhere } from "@/lib/books/elsewhere-store";
import { getUser } from "@/lib/session";

/** What a book that we do not have is about. */
export async function GET(
  _: Request,
  { params }: RouteContext<"/api/elsewhere/[work]">,
) {
  if (!(await getUser())) return fail("forbidden", 401);
  const { work } = await params;
  if (!isWork(work)) return fail("bad-book", 400);
  const about = await aboutElsewhere(work);
  return about === null ? fail("elsewhere", 502) : Response.json({ about });
}
