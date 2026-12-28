import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { returnCookie, toReturn } from "@/lib/return-to";
import { supabaseEnv } from "@/lib/supabase/env";

/** Keeps people logged in by renewing their session before it runs out. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseEnv) return response;

  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(all, headers) {
        for (const { name, value } of all) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of all)
          response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers))
          response.headers.set(name, value);
      },
    },
  });
  const { data, error } = await supabase.auth.getClaims();

  // They will be asked to log in, and come back here after that.
  const { pathname, search } = request.nextUrl;
  const wanted = toReturn(pathname + search);
  const opens = request.headers.get("accept")?.includes("text/html");
  const out = !data && !(error && isAuthRetryableFetchError(error));
  if (out && wanted && opens && !pathname.endsWith("/invite"))
    response.cookies.set(returnCookie, wanted, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 3600,
    });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|downloads/|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
