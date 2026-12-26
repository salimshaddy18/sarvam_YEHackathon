import "server-only";
import { getSupabase } from "../supabase/server";
import type {
  Award,
  Battles,
  Game,
  MyRoom,
  ReactionKind,
  Room,
  RoomError,
  Verdict,
} from "./shared";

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

/** Starts Book Hunt, or starts it again. Returns null when it worked. */
export async function startScribble(
  code: string,
  seconds: number,
  typing: boolean,
): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_scribble", {
    p_code: code,
    p_seconds: seconds,
    p_typing: typing,
  });
  if (result?.error)
    console.error("start_scribble failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

/** Checks one answer and scores it. */
export async function answerScribble(
  code: string,
  round: number,
  text: string,
): Promise<Verdict> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("answer_scribble", {
    p_code: code,
    p_round: round,
    p_text: text,
  });
  if (result?.error)
    console.error("answer_scribble failed:", result.error.message);
  return (result?.data as Verdict | null | undefined) ?? "failed";
}

/** Returns whether it was sent. */
export async function sendMessage(code: string, text: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("send_room_message", {
    p_code: code,
    p_text: text,
  });
  if (result?.error)
    console.error("send_room_message failed:", result.error.message);
  return result?.data === true;
}

/** Returns whether it was sent. */
export async function sendReaction(code: string, kind: ReactionKind) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("send_reaction", {
    p_code: code,
    p_kind: kind,
  });
  if (result?.error)
    console.error("send_reaction failed:", result.error.message);
  return result?.data === true;
}

/** Best scores and history. Null for guests, or if we could not ask. */
export async function getMyBattles(): Promise<Battles | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("my_battles");
  if (result?.error) console.error("my_battles failed:", result.error.message);
  return (result?.data as Battles | null | undefined) ?? null;
}

/** Achievements, or none if we could not ask. */
export async function getMyAwards(): Promise<Award[]> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("my_awards");
  if (result?.error) console.error("my_awards failed:", result.error.message);
  return (result?.data as Award[] | null | undefined) ?? [];
}
