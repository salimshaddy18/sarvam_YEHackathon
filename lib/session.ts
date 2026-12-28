import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Messages } from "./i18n/messages/en";
import { getSupabase } from "./supabase/server";

export type User = {
  /** The account's id in Supabase, or null for the local test account. */
  id: string | null;
  username: string;
  role: "reader" | "author";
  guest: boolean;
  /** When they joined. Null for the local test account. */
  since: string | null;
};

/** What went wrong: the name of a message under authErrors. */
export type AuthError = keyof Messages["authErrors"];

/**
 * A made-up account for trying the app without Supabase. It works only under
 * `npm run dev`. The repo is public, so these details must never open anything
 * on a live site.
 */
export const testName = "test";
const testUser: User = {
  id: null,
  username: testName,
  role: "reader",
  guest: false,
  since: null,
};
const testEmail = "test@test.com";
const testPassword = "password";
const testCookie = "bookedin-test-user";
const testUserAllowed = process.env.NODE_ENV === "development";

const errors: Record<string, AuthError> = {
  invalid_credentials: "noMatch",
  email_not_confirmed: "emailNotConfirmed",
  email_exists: "emailTaken",
  user_already_exists: "emailTaken",
  email_address_invalid: "emailShape",
  email_address_not_authorized: "failed",
  weak_password: "passwordWeak",
  over_email_send_rate_limit: "tooMany",
  over_request_rate_limit: "tooMany",
  anonymous_provider_disabled: "notOpen",
  signup_disabled: "notOpen",
};
export const explain = (error: { code?: string }): AuthError =>
  errors[error.code ?? ""] ?? "failed";

/** Logs in. Returns null when it worked. */
export async function logIn(
  email: string,
  password: string,
): Promise<AuthError | null> {
  const store = await cookies();
  const isTest = [testUser.username, testEmail].includes(email.toLowerCase());
  if (testUserAllowed && isTest && password === testPassword) {
    store.set(testCookie, "1", { httpOnly: true, sameSite: "lax" });
    return null;
  }

  const supabase = await getSupabase();
  if (!supabase) return "noMatch";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return explain(error);
  store.delete(testCookie);
  return null;
}

/** Makes an account. "confirm" means they must open the link we emailed. */
export async function signUp(details: {
  username: string;
  email: string;
  password: string;
  role: User["role"];
}): Promise<{ error: AuthError } | { next: "enter" | "confirm" }> {
  const { username, email, password, role } = details;
  const supabase = await getSupabase();
  if (!supabase) return { error: "notOpen" };

  const taken = await supabase.rpc("username_taken", { name: username });
  if (taken.error) return { error: "failed" };
  if (taken.data) return { error: "usernameTaken" };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, role } },
  });
  if (error) return { error: explain(error) };
  if (!data.session) return { next: "confirm" };
  (await cookies()).delete(testCookie);
  return { next: "enter" };
}

/** A temporary account. It is gone once they log out or clear the browser. */
export async function enterAsGuest(): Promise<AuthError | null> {
  const supabase = await getSupabase();
  if (!supabase) return "notOpen";
  const { error } = await supabase.auth.signInAnonymously();
  if (error) return explain(error);
  (await cookies()).delete(testCookie);
  return null;
}

export async function logOut() {
  (await cookies()).delete(testCookie);
  const supabase = await getSupabase();
  await supabase?.auth.signOut({ scope: "local" });
}

/** Anyone with their own account. Guests and the test account have none. */
export const canPublish = (user: User): user is User & { id: string } =>
  user.id !== null && !user.guest;

/** What the login itself says. It needs no question to the database. */
const getClaims = cache(async () => {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  // Nobody answered. That is not the same as being logged out.
  if (error && isAuthRetryableFetchError(error)) throw error;
  return data?.claims ?? null;
});

const isTester = async () =>
  testUserAllowed && (await cookies()).has(testCookie);

/**
 * Who is asking, known at once. Enough for loading what is theirs, so a page
 * can ask for that and for `requireUser` at the same time.
 */
export type Me = Pick<User, "id">;

/** The email they log in with. Only for their own screens. */
export const getEmail = async () => (await getClaims())?.email ?? "";

/** Null when nobody is logged in. */
export const getMe = cache(async (): Promise<Me | null> => {
  if (await isTester()) return testUser;
  const claims = await getClaims();
  return claims && { id: claims.sub };
});

/** Sends everyone who is not logged in to the landing page. */
export async function requireMe(): Promise<Me> {
  return (await getMe()) ?? redirect("/");
}

/** The person who is logged in, or null. */
export const getUser = cache(async (): Promise<User | null> => {
  if (await isTester()) return testUser;
  const claims = await getClaims();
  const supabase = claims && (await getSupabase());
  if (!supabase) return null;
  const { data: profile, error: unread } = await supabase
    .from("profiles")
    .select("username, role, created_at")
    .eq("id", claims.sub)
    .maybeSingle();
  if (unread) throw new Error("The profile could not be read.");
  return (
    profile && {
      id: claims.sub,
      username: profile.username,
      role: profile.role === "author" ? "author" : "reader",
      guest: claims.is_anonymous === true,
      since: profile.created_at,
    }
  );
});

/** The person who is logged in. Sends everyone else to the landing page. */
export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect("/");
}
