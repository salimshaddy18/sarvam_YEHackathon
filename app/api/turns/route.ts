import { getRelays } from "@/components/reading/relay/relays";
import { getUser } from "@/lib/session";

/** How many relays with a friend wait for this reader. For the menu's dot. */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const relays = (await getRelays(user)) ?? [];
  // Practising alone is always your own turn, so nobody is waiting.
  const turns = relays.filter(({ turn, other }) => turn && other).length;
  return Response.json({ turns });
}
