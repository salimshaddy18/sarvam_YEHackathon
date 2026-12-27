import { finishTurn } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** The player has finished talking before the time is up. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/done">,
) {
  const code = toCode((await params).code);
  const { round } = (await request.json().catch(() => null)) ?? {};
  if (!code || !Number.isInteger(round)) return new Response(null, { status: 400 });
  return new Response(null, { status: (await finishTurn(code, round)) ? 204 : 503 });
}
