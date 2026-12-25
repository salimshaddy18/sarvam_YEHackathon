import type { User } from "./session";

/**
 * The last page read in each book, by slug.
 * TODO: read this from Supabase. Until then only the local test user has any,
 * so the screens have something to show.
 */
export function getProgress(user: User): Record<string, number> {
  if (process.env.NODE_ENV !== "development" || user.username !== "test")
    return {};
  return { "sherlock-holmes": 96, "jungle-book": 41, gitanjali: 53 };
}
