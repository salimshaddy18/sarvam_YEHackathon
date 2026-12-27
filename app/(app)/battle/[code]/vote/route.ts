import { voteFor } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** A vote for the best answer of the round. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/vote">,
) {
  const code = toCode((await params).code);
  const { round, player } = (await request.json().catch(() => null)) ?? {};
  if (!code || !Number.isInteger(round) || !/^[0-9a-f-]{36}$/i.test(String(player)))
    return new Response(null, { status: 400 });
  return new Response(null, { status: (await voteFor(code, round, String(player))) ? 204 : 409 });
}
