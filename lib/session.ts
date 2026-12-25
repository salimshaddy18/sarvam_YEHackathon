import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type User = {
  username: string;
  email: string;
  role: "reader" | "author";
};

/**
 * A made-up account for trying the app before Supabase is connected.
 * It works only under `npm run dev`. The repo is public, so these details must
 * never open anything on a live site.
 */
const testUser: User = {
  username: "test",
  email: "test@test.com",
  role: "reader",
};
const testPassword = "password";
const testCookie = "bookedin-test-user";
const testUserAllowed = process.env.NODE_ENV === "development";

/** Logs in and returns true, or returns false if the details are wrong. */
export async function logIn(identifier: string, password: string) {
  const name = identifier.toLowerCase();
  const matches =
    (name === testUser.username || name === testUser.email) &&
    password === testPassword;
  if (!testUserAllowed || !matches) return false;

  (await cookies()).set(testCookie, "1", { httpOnly: true, sameSite: "lax" });
  return true;
}

export async function logOut() {
  (await cookies()).delete(testCookie);
}

/** The person who is logged in, or null. */
export async function getUser(): Promise<User | null> {
  const cookieStore = await cookies();
  return testUserAllowed && cookieStore.has(testCookie) ? testUser : null;
}

/** The person who is logged in. Sends everyone else to the landing page. */
export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect("/");
}
