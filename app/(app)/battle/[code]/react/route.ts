import { sendReaction } from "@/lib/battle/rooms";
import { isReaction, toCode } from "@/lib/battle/shared";

/** One reaction for everyone in the room. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/react">,
) {
  const code = toCode((await params).code);
  const { kind } = (await request.json().catch(() => null)) ?? {};
  if (!code || !isReaction(kind)) return new Response(null, { status: 400 });
  const sent = await sendReaction(code, kind);
  return new Response(null, { status: sent ? 204 : 409 });
}
