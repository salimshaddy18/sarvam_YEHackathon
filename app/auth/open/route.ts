import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { resetCookie } from "@/lib/return-to";
import { getSupabase } from "@/lib/supabase/server";

/** Where the links in our emails lead. Each one works once. */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const supabase = code ? await getSupabase() : null;
  const result =
    supabase && (await supabase.auth.exchangeCodeForSession(code!));
  if (!result || result.error) redirect("/forgot?old=1");
  // supabase-js knows this, but leaves it out of its types.
  if ((result.data as { redirectType?: string }).redirectType !== "recovery")
    redirect("/library");
  (await cookies()).set(resetCookie, "1", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 15,
  });
  redirect("/new-password");
}
