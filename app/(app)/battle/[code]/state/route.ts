import { getRoom } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/**
 * The room right now. The room screen asks every two seconds. The database
 * checks who is asking, so a stranger gets the same answer as for no room.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/battle/[code]/state">,
) {
  const code = toCode((await params).code);
  const room = code ? await getRoom(code) : "outside";
  if (room === "outside") return new Response(null, { status: 404 });
  if (room === "failed") return new Response(null, { status: 503 });
  return Response.json(room, { headers: { "Cache-Control": "no-store" } });
}
