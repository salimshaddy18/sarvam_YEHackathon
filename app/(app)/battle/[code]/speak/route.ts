import { addWords, getRoom } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";
import { transcribe } from "@/lib/sarvam";

const maxBytes = 2 * 1024 * 1024; // Far more than 30 seconds of speech.

/** Part of what a player says in a debate, spoken or typed. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/speak">,
) {
  const problem = (status: number) => new Response(null, { status });
  const code = toCode((await params).code);
  if (!code) return problem(400);
  if (Number(request.headers.get("content-length")) > maxBytes) return problem(413);
  const form = await request.formData().catch(() => null);
  const turn = Number(form?.get("turn"));
  const audio = form?.get("audio");
  const typed = form?.get("text");
  if (turn !== 1 && turn !== 2) return problem(400);

  if (typeof typed === "string" && typed.trim())
    return problem((await addWords(code, turn, typed.slice(0, 1500), true)) ? 204 : 409);
  if (!(audio instanceof File) || !audio.size || audio.size > maxBytes)
    return problem(400);

  // Writing out speech spends credits, so only for a player whose turn it is.
  const room = await getRoom(code);
  if (typeof room === "string") return problem(404);
  const phases = turn === 1 ? ["talk", "read"] : ["reply", "judge"];
  if (room.status !== "playing" || !phases.includes(room.debate?.phase ?? ""))
    return problem(409);
  const text = await transcribe(audio);
  if (text === null) return problem(502);
  // A quiet moment is fine. There is just nothing to add.
  if (!text) return problem(204);
  return problem((await addWords(code, turn, text, false)) ? 204 : 409);
}
