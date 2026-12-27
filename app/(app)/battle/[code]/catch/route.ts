import { catchWord } from "@/lib/battle/rooms";
import { toCode } from "@/lib/battle/shared";

const isWhole = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) < 1000;

/** "Caught you!" on one word of the story. Answers with a Catch. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/battle/[code]/catch">,
) {
  const code = toCode((await params).code);
  const { turn, spot }: { turn?: number; spot?: number } =
    (await request.json().catch(() => null)) ?? {};
  if (!code || !isWhole(turn) || !isWhole(spot))
    return new Response(null, { status: 400 });
  return Response.json(await catchWord(code, turn, spot));
}
