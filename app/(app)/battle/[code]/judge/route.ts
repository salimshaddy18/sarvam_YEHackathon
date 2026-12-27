import { judge } from "@/lib/battle/judge";
import { claimParty, saveParty } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { getLanguage } from "@/lib/i18n/server";

/** Long enough for the AI on Vercel. */
export const maxDuration = 60;

/**
 * Scores a round. Every screen asks, and the database lets only one through.
 * The points come with the next look at the room.
 */
export async function POST(
  _request: Request,
  { params }: RouteContext<"/battle/[code]/judge">,
) {
  const code = toCode((await params).code);
  if (!code) return new Response(null, { status: 400 });
  const round = await claimParty(code);
  if (round) await saveParty(code, round.number, await judge(round, await getLanguage()));
  return new Response(null, { status: 204 });
}
