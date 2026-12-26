import { answerScribble } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/**
 * One answer in Book Hunt. A route and not an action, because actions wait for
 * each other and every second counts here.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/answer">,
) {
  const code = toCode((await params).code);
  const { round, text } = (await request.json().catch(() => null)) ?? {};
  if (!code || !Number.isInteger(round) || typeof text !== "string")
    return new Response(null, { status: 400 });
  return Response.json({
    verdict: await answerScribble(code, round, text.slice(0, 80)),
  });
}
