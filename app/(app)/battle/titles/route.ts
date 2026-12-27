import { getTitles } from "@/lib/battle/rooms";

/** Every book people can search for in Guess the Book. It rarely changes. */
export async function GET() {
  const titles = await getTitles();
  if (!titles) return new Response(null, { status: 502 });
  return Response.json(titles, {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}
