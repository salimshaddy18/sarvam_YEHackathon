import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";
import type { Database } from "./types";

/**
 * Supabase as the person who is logged in, for server components, actions and
 * route handlers. Null if .env.local has no Supabase values.
 */
export async function getSupabase() {
  if (!supabaseEnv) return null;
  const store = await cookies();
  return createServerClient<Database>(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(all) {
        try {
          for (const { name, value, options } of all)
            store.set(name, value, options);
        } catch {
          // Pages cannot set cookies. proxy.ts keeps the login fresh for them.
        }
      },
    },
  });
}
