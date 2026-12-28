import "server-only";
import { cookies, headers } from "next/headers";
import { knownCookie } from "./return-to";
import { explain, getEmail, getUser, type AuthError } from "./session";
import { getSupabase } from "./supabase/server";

type Field = "username" | "email" | "password";

/** What is wrong with these, by field. Empty when all is well. */
export function checkAccount(given: Partial<Record<Field, string>>) {
  const { username, email, password } = given;
  const errors: Partial<Record<Field, AuthError>> = {};
  // "guest_" marks a guest everywhere in the app.
  if (
    username !== undefined &&
    (!/^[a-zA-Z0-9_]{3,20}$/.test(username) || /^guest_/i.test(username))
  )
    errors.username = "usernameShape";
  if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = "emailShape";
  if (password !== undefined) {
    // Longer passwords than 72 bytes are not supported.
    if (new TextEncoder().encode(password).length > 72)
      errors.password = "passwordLong";
    if (password.length < 8) errors.password = "passwordShort";
  }
  return errors;
}

/** From now on this browser is offered "Log in" first. */
export const rememberBrowser = async () =>
  (await cookies()).set(knownCookie, "1", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

/** Turns a guest into a full account. Everything they did here stays theirs. */
export async function keepGuest(details: {
  username: string;
  email: string;
  password: string;
}): Promise<AuthError | "confirm" | null> {
  const { username, email, password } = details;
  const [user, supabase] = await Promise.all([getUser(), getSupabase()]);
  if (!supabase || !user?.guest) return "failed";

  const taken = await supabase.rpc("username_taken", { name: username });
  if (taken.error) return "failed";
  if (taken.data) return "usernameTaken";
  const { data, error } = await supabase.auth.updateUser({ email, password });
  if (error) return explain(error);
  // Only if Supabase is set to confirm emails. They can pick a username after.
  if (data.user.is_anonymous) return "confirm";

  // The login still says "guest" until it is renewed.
  await supabase.auth.refreshSession();
  await rememberBrowser();
  return rename(username);
}

export async function rename(username: string): Promise<AuthError | null> {
  const supabase = await getSupabase();
  const { error } = (await supabase?.rpc("change_username", {
    p_name: username,
  })) ?? { error: { code: "" } };
  if (!error) return null;
  return error.code === "23505" ? "usernameTaken" : "failed";
}

/** Whether this is really them, and not someone who found the phone open. */
async function isTheirs(password: string): Promise<AuthError | null> {
  const supabase = await getSupabase();
  const email = await getEmail();
  if (!supabase || !email) return "failed";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) return null;
  const problem = explain(error);
  return problem === "noMatch" ? "notPassword" : problem;
}

/** Sets a new password and ends their logins everywhere else. */
export async function setPassword(password: string): Promise<AuthError | null> {
  const supabase = await getSupabase();
  if (!supabase) return "failed";
  const { error } = await supabase.auth.updateUser({ password });
  // The same password again is not a problem: it is what they asked for.
  if (error && error.code !== "same_password") return explain(error);
  await supabase.auth.signOut({ scope: "others" });
  return null;
}

export const changePassword = async (current: string, next: string) =>
  (await isTheirs(current)) ?? setPassword(next);

/** Emails a link to choose a new password. It says nothing about who has an account. */
export async function sendReset(email: string): Promise<AuthError | null> {
  const supabase = await getSupabase();
  const origin = (await headers()).get("origin");
  if (!supabase || !origin) return "failed";
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/open`,
  });
  return error && explain(error);
}

/** Deletes the account, its files and its login. */
export async function deleteAccount(
  password: string,
): Promise<AuthError | null> {
  const [user, supabase] = await Promise.all([getUser(), getSupabase()]);
  if (!supabase || !user?.id) return "failed";
  const wrong = user.guest ? null : await isTheirs(password);
  if (wrong) return wrong;

  // The recordings and covers go first. Nobody could remove them afterwards.
  for (const bucket of ["voice-notes", "book-covers"]) {
    const files = supabase.storage.from(bucket);
    for (;;) {
      const { data, error } = await files.list(user.id, { limit: 100 });
      if (error) return "failed";
      if (data.length === 0) break;
      const gone = await files.remove(
        data.map(({ name }) => `${user.id}/${name}`),
      );
      if (gone.error || gone.data.length === 0) return "failed";
    }
  }
  const { error } = await supabase.rpc("delete_account");
  if (error) return "failed";
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(knownCookie);
  return null;
}
