"use server";

import { redirect } from "next/navigation";
import type { Messages } from "@/lib/i18n/messages/en";
import { logIn, logOut } from "@/lib/session";

export type AuthIntent = "login" | "signup" | "guest";
type Field = "identifier" | "username" | "email" | "password";

export type AuthState = {
  intent?: AuthIntent;
  /** True when the form was fine but accounts are not open yet. */
  notOpen?: boolean;
  /** Names of messages, so the text can be shown in any language. */
  errors?: Partial<Record<Field, keyof Messages["authErrors"]>>;
  /** Sent back so the form keeps what was typed. Never includes the password. */
  values?: { identifier: string; username: string; email: string; role: string };
};

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function authenticate(
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const requested = text(form, "intent");
  const intent: AuthIntent =
    requested === "guest" || requested === "login" ? requested : "signup";
  const password = text(form, "password");
  const values = {
    identifier: text(form, "identifier").trim(),
    username: text(form, "username").trim(),
    email: text(form, "email").trim(),
    role: text(form, "role") === "author" ? "author" : "reader",
  };

  const errors: AuthState["errors"] = {};
  if (intent === "login") {
    if (!values.identifier) errors.identifier = "identifierMissing";
    if (!password) errors.password = "passwordMissing";
  }
  if (intent === "signup") {
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(values.username))
      errors.username = "usernameShape";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
      errors.email = "emailShape";
    if (password.length < 8) errors.password = "passwordShort";
  }
  if (Object.keys(errors).length > 0) return { intent, errors, values };

  if (intent === "login") {
    if (await logIn(values.identifier, password)) redirect("/library");
    return {
      intent,
      values,
      errors: { password: "noMatch" },
    };
  }

  // TODO: connect Supabase here. Until then nobody can register, so say so.
  return { intent, values, notOpen: true };
}

export async function endSession() {
  await logOut();
  redirect("/");
}
