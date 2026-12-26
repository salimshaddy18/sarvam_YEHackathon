import "server-only";
import { getSupabase } from "../supabase/server";
import type { Game, MyRoom, Room, RoomError } from "./shared";

// The rules live in the database functions, in supabase/migrations/. Each one
// works out who is asking from their login.

/** Opens a room. Returns its code, or null if that did not work. */
export async function createRoom(game: Game): Promise<string | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("create_room", { p_game: game });
  if (result?.error) console.error("create_room failed:", result.error.message);
  return result?.data ?? null;
}

/** Joins a room. Returns null when it worked, or if they were already in it. */
export async function joinRoom(code: string): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("join_room", { p_code: code });
  if (result?.error) console.error("join_room failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

/** Returns whether it worked. */
export async function leaveRoom(code: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("leave_room", { p_code: code });
  if (result?.error) console.error("leave_room failed:", result.error.message);
  return Boolean(result && !result.error);
}

/** The room as its players see it. "outside" means the person is not in it. */
export async function getRoom(
  code: string,
): Promise<Room | "outside" | "failed"> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("room_state", { p_code: code });
  // Not allowed to ask: their login has run out.
  if (result?.error?.code === "42501") return "outside";
  if (result?.error) console.error("room_state failed:", result.error.message);
  if (!result || result.error) return "failed";
  return (result.data as Room | null) ?? "outside";
}

/** The rooms this person can go back to, or null if we could not ask. */
export async function getMyRooms(): Promise<MyRoom[] | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("my_rooms");
  if (result?.error) console.error("my_rooms failed:", result.error.message);
  return (result?.data as MyRoom[] | null | undefined) ?? null;
}
