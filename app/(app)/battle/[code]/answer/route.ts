import { answerScribble, getRoom } from "@/lib/battle/rooms";
import { toCode, type Verdict } from "@/lib/battle/shared";
import { transcribe } from "@/lib/sarvam";

const maxBytes = 1024 * 1024; // Far more than one round of speech.

/**
 * One answer in Book Hunt, as text or as speech. A route and not an action,
 * because actions wait for each other and every second counts here.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/answer">,
) {
  const problem = (status: number) => new Response(null, { status });
  const reply = (verdict: Verdict, text: string) => Response.json({ verdict, text });
  const code = toCode((await params).code);
  if (!code) return problem(400);

  if (request.headers.get("content-type")?.startsWith("multipart/")) {
    if (Number(request.headers.get("content-length")) > maxBytes) return problem(413);
    const form = await request.formData().catch(() => null);
    const round = Number(form?.get("round"));
    const audio = form?.get("audio");
    if (!(audio instanceof File) || !audio.size || audio.size > maxBytes)
      return problem(400);

    // Writing out speech spends credits, so only for someone still answering.
    const room = await getRoom(code);
    if (typeof room === "string") return problem(404);
    const mine = room.players.find((player) => player.me);
    if (!room.voice || room.round?.phase !== "play" || room.round.number !== round || mine?.found)
      return reply("late", "");
    const said = await transcribe(audio);
    if (said === null) return problem(502);
    // Sarvam ends what it hears with a full stop.
    const text = said.replace(/[.।]+$/, "").slice(0, 80);
    // Without words there is nothing to check. The empty text tells the screen.
    return reply(text ? await answerScribble(code, round, text) : "failed", text);
  }

  const { round, text } = (await request.json().catch(() => null)) ?? {};
  if (!Number.isInteger(round) || typeof text !== "string") return problem(400);
  return reply(await answerScribble(code, round, text.slice(0, 80)), text);
}
