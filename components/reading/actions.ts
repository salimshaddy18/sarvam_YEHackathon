"use server";

import { revalidatePath } from "next/cache";
import type { Place } from "@/lib/progress-cookie";
import { setPlace } from "@/lib/progress";
import { getUser } from "@/lib/session";

/** Saves the place when the reader closes, and updates every other screen. */
export async function savePlace(slug: string, place: Place) {
  const user = await getUser();
  if (user && (await setPlace(user, slug, place)))
    revalidatePath("/", "layout");
}
