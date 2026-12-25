"use server";

import { revalidatePath } from "next/cache";
import { toCard } from "@/lib/card";
import { setCard } from "@/lib/card-store";
import { getUser } from "@/lib/session";

/** Saves the card and refreshes every screen that uses it. */
export async function saveCard(card: unknown) {
  const user = await getUser();
  if (!user) return false;
  const saved = await setCard(user, { ...toCard(card), made: true });
  if (saved) revalidatePath("/", "layout");
  return saved;
}
