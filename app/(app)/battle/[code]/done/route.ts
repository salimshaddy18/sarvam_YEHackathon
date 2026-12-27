import { finishStoryTurn, finishTurn } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** The player has finished talking before the time is up. ?story is for the story game. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/done">,
) {
  const code = toCode((await params).code);
  const { round } = (await request.json().catch(() => null)) ?? {};
  if (!code || !Number.isInteger(round)) return new Response(null, { status: 400 });
  const finish = new URL(request.url).searchParams.has("story") ? finishStoryTurn : finishTurn;
  return new Response(null, { status: (await finish(code, round)) ? 204 : 503 });
}
