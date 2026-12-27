import { guessBook } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** One guess in Guess the Book, or a skip when the title is null. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/guess">,
) {
  const code = toCode((await params).code);
  const { round, clues, title } = (await request.json().catch(() => null)) ?? {};
  if (
    !code ||
    !Number.isInteger(round) ||
    !Number.isInteger(clues) ||
    !(title === null || Number.isInteger(title))
  )
    return new Response(null, { status: 400 });
  return Response.json({ verdict: await guessBook(code, round, clues, title) });
}
