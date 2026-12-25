"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Supabase from the browser, as the person who is logged in. Row level security
 * decides what they may see and change. Null without .env.local values.
 */
export const db = () =>
  supabaseEnv
    ? createBrowserClient(supabaseEnv.url, supabaseEnv.key)
    : null;

export async function myId() {
  const session = await db()?.auth.getSession();
  return session?.data.session?.user.id ?? null;
}

/** True when the tables have not been created in Supabase yet. */
export const missingTable = (error: { code?: string } | null) =>
  error?.code === "PGRST205" || error?.code === "42P01";

export function newId() {
  // crypto.randomUUID only exists on https and localhost.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
