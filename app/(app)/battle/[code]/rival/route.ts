import { argueBack } from "@/lib/battle/judge";
import { getRoom, setRival } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { getLanguage } from "@/lib/i18n/server";

export const maxDuration = 60;

/** The AI answers someone who plays alone. It comes with the next look at the room. */
export async function POST(
  _request: Request,
  { params }: RouteContext<"/battle/[code]/rival">,
) {
  const code = toCode((await params).code);
  if (!code) return new Response(null, { status: 400 });
  // The database lets one request through, and only for a player who is alone.
  if (await setRival(code, "")) {
    const room = await getRoom(code);
    const debate = typeof room === "string" ? null : room.debate;
    const said = debate && (await argueBack(
      debate.topic.en,
      debate.words.find(({ turn }) => turn === 1)?.text ?? "",
      await getLanguage(),
    ));
    if (said) await setRival(code, said);
  }
  return new Response(null, { status: 204 });
}
