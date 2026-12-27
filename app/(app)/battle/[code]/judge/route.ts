import { judge, reviewStory } from "@/lib/battle/judge";
import { claimParty, claimStory, saveParty, saveStory } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { getLanguage } from "@/lib/i18n/server";

/** Long enough for the AI on Vercel. */
export const maxDuration = 60;

/**
 * Scores a round of Topic Battle, or with ?story a whole story. Every screen asks, and the database lets only one through.
 * The points come with the next look at the room.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/judge">,
) {
  const code = toCode((await params).code);
  if (!code) return new Response(null, { status: 400 });
  if (new URL(request.url).searchParams.has("story")) {
    const story = await claimStory(code);
    if (story) await saveStory(code, await reviewStory(story, await getLanguage()));
    return new Response(null, { status: 204 });
  }
  const round = await claimParty(code);
  if (round) await saveParty(code, round.number, await judge(round, await getLanguage()));
  return new Response(null, { status: 204 });
}
