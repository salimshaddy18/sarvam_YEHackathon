import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";

/** Where our product page lives. Its visits are counted apart from the app's. */
const pages = [
  "bookedin-reads.netlify.app",
  "salimshaddy18.github.io",
  "prathamj07.github.io",
];

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Counts one page view. `npm run visitors` shows the numbers. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  const origin = request.headers.get("origin");
  const key = process.env.TRANSLATION_SAVE_KEY;
  if (!origin || !supabaseEnv || !key || !URL.canParse(origin)) return done;
  const { host } = new URL(origin);
  const place = pages.includes(host)
    ? "page"
    : host === request.headers.get("host")
      ? "app"
      : null;
  const visitor = (await request.text().catch(() => "")).slice(0, 40);
  if (!place || !uuid.test(visitor)) return done;

  const { error } = await createClient<Database>(
    supabaseEnv.url,
    supabaseEnv.key,
    { auth: { persistSession: false } },
  ).rpc("count_visit", { p_key: key, p_visitor: visitor, p_place: place });
  if (error) console.error("The visit was not counted:", error.message);
  return done;
}
