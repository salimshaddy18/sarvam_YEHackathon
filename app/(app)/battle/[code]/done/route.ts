import { finishTurn } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** The player has finished their turn before the time is up. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/done">,
) {
  const code = toCode((await params).code);
  const { turn } = (await request.json().catch(() => null)) ?? {};
  if (!code || (turn !== 1 && turn !== 2)) return new Response(null, { status: 400 });
  return new Response(null, { status: (await finishTurn(code, turn)) ? 204 : 503 });
}
