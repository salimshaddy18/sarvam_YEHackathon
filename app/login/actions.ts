"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkAccount, rememberBrowser } from "@/lib/account";
import { returnCookie, toReturn } from "@/lib/return-to";
import {
  enterAsGuest,
  logIn,
  logOut,
  signUp,
  type AuthError,
} from "@/lib/session";

export type AuthIntent = "login" | "signup" | "guest";
type Field = "identifier" | "username" | "email" | "password";

export type AuthState = {
  intent?: AuthIntent;
  /** True when they must open the link in their email before logging in. */
  confirm?: boolean;
  /** A problem that belongs to no single field. */
  problem?: AuthError;
  /** Names of messages, so the text can be shown in any language. */
  errors?: Partial<Record<Field, AuthError>>;
  /** Sent back so the form keeps what was typed. Never includes the password. */
  values?: {
    identifier: string;
    username: string;
    email: string;
    role: string;
  };
};

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** Which field to mark for each error. Anything else is shown below the form. */
const fields: Partial<Record<AuthError, Field>> = {
  noMatch: "password",
  passwordWeak: "password",
  usernameTaken: "username",
  emailTaken: "email",
  emailShape: "email",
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
  } as const;

  const errors: AuthState["errors"] = {};
  if (intent === "login") {
    if (!values.identifier) errors.identifier = "identifierMissing";
    if (!password) errors.password = "passwordMissing";
  }
  if (intent === "signup") {
    const { username, email } = values;
    Object.assign(errors, checkAccount({ username, email, password }));
  }
  if (Object.keys(errors).length > 0) return { intent, errors, values };

  let error: AuthError | null;
  if (intent === "signup") {
    const result = await signUp({ ...values, password });
    if ("next" in result && result.next === "confirm")
      return { intent, values, confirm: true };
    error = "error" in result ? result.error : null;
  } else {
    error =
      intent === "guest"
        ? await enterAsGuest()
        : await logIn(values.identifier, password);
  }
  if (!error) {
    const store = await cookies();
    const wanted = toReturn(store.get(returnCookie)?.value);
    store.delete(returnCookie);
    if (intent !== "guest")
      await rememberBrowser();
    // New readers make their card first, and then go on.
    if (intent !== "signup") redirect(wanted ?? "/library");
    redirect(wanted ? `/welcome?next=${encodeURIComponent(wanted)}` : "/welcome");
  }

  const field = intent === "guest" ? undefined : fields[error];
  return field
    ? { intent, values, errors: { [field]: error } }
    : { intent, values, problem: error };
}

export async function endSession() {
  await logOut();
  redirect("/");
}
