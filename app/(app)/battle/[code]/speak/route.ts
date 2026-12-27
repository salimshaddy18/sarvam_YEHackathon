import { addWords, getRoom } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { getLanguage } from "@/lib/i18n/server";
import { transcribe } from "@/lib/sarvam";

const maxBytes = 2 * 1024 * 1024; // Far more than 30 seconds of speech.

/** What a player says in Topic Battle, spoken or typed. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/speak">,
) {
  const problem = (status: number) => new Response(null, { status });
  const code = toCode((await params).code);
  if (!code) return problem(400);
  if (Number(request.headers.get("content-length")) > maxBytes) return problem(413);
  const form = await request.formData().catch(() => null);
  const round = Number(form?.get("round"));
  const audio = form?.get("audio");
  const typed = form?.get("text");
  if (!Number.isInteger(round)) return problem(400);
  const language = await getLanguage();

  if (typeof typed === "string" && typed.trim())
    return problem((await addWords(code, round, typed.slice(0, 600), true, language)) ? 204 : 409);
  if (!(audio instanceof File) || !audio.size || audio.size > maxBytes)
    return problem(400);

  // Writing out speech spends credits, so only for a player whose turn it is.
  const room = await getRoom(code);
  if (typeof room === "string") return problem(404);
  const { party } = room;
  if (
    room.status !== "playing" ||
    party?.number !== round ||
    !party.topic ||
    !["talk", "settle"].includes(party.phase)
  )
    return problem(409);
  const text = await transcribe(audio);
  if (text === null) return problem(502);
  // A quiet moment is fine. There is just nothing to add.
  if (!text) return problem(204);
  return problem((await addWords(code, round, text, false, language)) ? 204 : 409);
}
