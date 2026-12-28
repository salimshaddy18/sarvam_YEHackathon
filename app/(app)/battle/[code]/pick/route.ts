import { pickAnswer } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

/** One tap on an answer in Book with Friends. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/pick">,
) {
  const code = toCode((await params).code);
  const { number, choice } = (await request.json().catch(() => null)) ?? {};
  if (!code || !Number.isInteger(number) || !Number.isInteger(choice))
    return new Response(null, { status: 400 });
  return new Response(null, { status: (await pickAnswer(code, number, choice)) ? 204 : 409 });
}
