"use server";

import { cookies } from "next/headers";
import { isLanguage } from "./languages";

export async function setLanguage(language: string) {
  if (!isLanguage(language)) return;
  (await cookies()).set("language", language, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
