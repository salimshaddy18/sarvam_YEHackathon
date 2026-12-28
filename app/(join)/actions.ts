"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkAccount, sendReset, setPassword } from "@/lib/account";
import { resetCookie } from "@/lib/return-to";
import { requireMe, type AuthError } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export type ForgotState = { error?: AuthError; sent?: boolean; email?: string };

export async function forgot(
  _: ForgotState,
  form: FormData,
): Promise<ForgotState> {
  const email = text(form, "email").trim();
  const error = checkAccount({ email }).email ?? (await sendReset(email));
  return error ? { error, email } : { sent: true, email };
}

export type NewPasswordState = { error?: AuthError };

/** Only for someone who just opened the link in our email. */
export async function saveNewPassword(
  _: NewPasswordState,
  form: FormData,
): Promise<NewPasswordState> {
  await requireMe();
  const store = await cookies();
  if (!store.has(resetCookie)) redirect("/forgot?old=1");
  const password = text(form, "password");
  const error =
    checkAccount({ password }).password ?? (await setPassword(password));
  if (error) return { error };
  store.delete(resetCookie);
  redirect("/library");
}

/** Makes this person friends with whoever shared the link. */
export async function acceptLink(code: string) {
  await requireMe();
  const supabase = await getSupabase();
  const { data } = (await supabase?.rpc("use_friend_link", {
    p_code: String(code),
  })) ?? { data: false };
  if (!data) return false;
  redirect("/profile?tab=friends");
}
