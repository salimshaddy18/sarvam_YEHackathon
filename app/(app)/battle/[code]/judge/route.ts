import { judge } from "@/lib/battle/judge";
import { claimDebate, saveVerdict } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** Long enough for the AI on Vercel. */
export const maxDuration = 60;

/**
 * Scores the debate. Both screens ask, and the database lets only one through.
 * The scores come with the next look at the room.
 */
export async function POST(
  _request: Request,
  { params }: RouteContext<"/battle/[code]/judge">,
) {
  const code = toCode((await params).code);
  if (!code) return new Response(null, { status: 400 });
  const debate = await claimDebate(code);
  if (debate)
    await saveVerdict(code, await judge(debate.topic, debate.players, debate.rival));
  return new Response(null, { status: 204 });
}
