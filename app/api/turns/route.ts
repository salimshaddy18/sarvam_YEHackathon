import { getRelays } from "@/components/reading/relay/relays";
import { getUser } from "@/lib/session";

/** The relays in which a friend waits for this reader, the newest first. */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const relays = (await getRelays(user)) ?? [];
  // Practising alone is always your own turn, so nobody is waiting.
  const turns = relays
    .filter(({ turn, other }) => turn && other)
    .map(({ id, other, at }) => ({ id, name: other, at }));
  return Response.json({ turns });
}
