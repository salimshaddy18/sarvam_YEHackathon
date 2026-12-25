"use server";

import { redirect } from "next/navigation";
import { logIn, logOut } from "@/lib/session";

export type AuthIntent = "login" | "signup" | "guest";
type Field = "identifier" | "username" | "email" | "password";

export type AuthState = {
  intent?: AuthIntent;
  message?: string;
  errors?: Partial<Record<Field, string>>;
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
    if (!values.identifier) errors.identifier = "Enter your email or username.";
    if (!password) errors.password = "Enter your password.";
  }
  if (intent === "signup") {
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(values.username))
      errors.username =
        "Use 3 to 20 letters, numbers or underscores, with no spaces.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
      errors.email = "Enter a full email address, like meera@example.com.";
    if (password.length < 8) errors.password = "Use at least 8 characters.";
  }
  if (Object.keys(errors).length > 0) return { intent, errors, values };

  if (intent === "login") {
    if (await logIn(values.identifier, password)) redirect("/library");
    return {
      intent,
      values,
      errors: { password: "That login and password do not match." },
    };
  }

  // TODO: connect Supabase here. Until then nobody can register, so say so.
  return {
    intent,
    values,
    message:
      "Accounts are not open yet. Nothing was saved, so please come back soon.",
  };
}

export async function endSession() {
  await logOut();
  redirect("/");
}
