"use server";

import { revalidatePath } from "next/cache";
import { requireMe } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/** Asks someone to be friends, or says yes if they asked first. */
export async function befriend(id: string) {
  const me = await requireMe();
  const supabase = me.id ? await getSupabase() : null;
  if (!supabase || !me.id || typeof id !== "string") return false;
  const yes = await supabase
    .from("friendships")
    .update({ status: "accepted" })
    .match({ requester: id, addressee: me.id })
    .select("requester");
  if (yes.error) return false;
  if (yes.data.length === 0) {
    const { error } = await supabase
      .from("friendships")
      .insert({ addressee: id });
    // Already asked, on another screen.
    if (error && error.code !== "23505") return false;
  }
  revalidatePath(`/reader/${id}`);
  return true;
}
