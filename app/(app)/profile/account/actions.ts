"use server";

import { revalidatePath } from "next/cache";
import {
  changePassword,
  checkAccount,
  deleteAccount,
  keepGuest,
  rename,
} from "@/lib/account";
import { requireMe, requireUser, type AuthError } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

export type AccountState = {
  errors?: Partial<
    Record<"username" | "email" | "password" | "current", AuthError>
  >;
  /** A problem that belongs to no single field. */
  problem?: AuthError;
  /** Sent back so the form keeps what was typed. Never includes a password. */
  values?: { username: string; email: string };
  done?: boolean;
  /** They must open the link in our email first. */
  confirm?: boolean;
};

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

/** Puts the problem next to the field it is about. */
const at = (error: AuthError): Pick<AccountState, "errors" | "problem"> => {
  const field = {
    usernameTaken: "username",
    emailTaken: "email",
    emailShape: "email",
    passwordWeak: "password",
    notPassword: "current",
  }[error as string];
  return field ? { errors: { [field]: error } } : { problem: error };
};

/** A guest adds an email and a password, and keeps everything. */
export async function keepAccount(
  _: AccountState,
  form: FormData,
): Promise<AccountState> {
  const values = {
    username: text(form, "username").trim(),
    email: text(form, "email").trim(),
  };
  const password = text(form, "password");
  const errors = checkAccount({ ...values, password });
  if (Object.keys(errors).length > 0) return { errors, values };
  const error = await keepGuest({ ...values, password });
  if (error === "confirm") return { values, confirm: true };
  // Even with an error the account can be theirs by now, without the new name.
  revalidatePath("/", "layout");
  return error ? { ...at(error), values } : { done: true, values };
}

export async function changeUsername(
  _: AccountState,
  form: FormData,
): Promise<AccountState> {
  const { guest } = await requireUser();
  const values = { username: text(form, "username").trim(), email: "" };
  const errors = checkAccount({ username: values.username });
  if (errors.username) return { errors, values };
  const error = guest ? "failed" : await rename(values.username);
  if (error) return { ...at(error), values };
  revalidatePath("/", "layout");
  return { done: true, values };
}

export async function savePassword(
  _: AccountState,
  form: FormData,
): Promise<AccountState> {
  await requireMe();
  const password = text(form, "password");
  const current = text(form, "current");
  const errors: AccountState["errors"] = checkAccount({ password });
  if (!current) errors.current = "passwordMissing";
  if (Object.keys(errors).length > 0) return { errors };
  const error = await changePassword(current, password);
  return error ? at(error) : { done: true };
}

/** Who can open your profile. Returns whether it was saved. */
export async function saveVisibility(visibility: "public" | "friends") {
  const me = await requireMe();
  const supabase = me.id ? await getSupabase() : null;
  if (!supabase || !me.id || !["public", "friends"].includes(visibility))
    return false;
  const { error } = await supabase
    .from("profile_settings")
    .upsert({ user_id: me.id, visibility });
  return !error;
}

/** Returns what went wrong, or null when the account is gone. */
export async function removeAccount(password: string) {
  await requireMe();
  return deleteAccount(String(password));
}
