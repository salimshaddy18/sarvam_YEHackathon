import { sendMessage } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** One message to the room. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/chat">,
) {
  const code = toCode((await params).code);
  const { text } = (await request.json().catch(() => null)) ?? {};
  if (!code || typeof text !== "string" || !text.trim())
    return new Response(null, { status: 400 });
  const sent = await sendMessage(code, text.slice(0, 300));
  return new Response(null, { status: sent ? 204 : 409 });
}
