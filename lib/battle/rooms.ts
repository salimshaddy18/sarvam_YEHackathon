import "server-only";
import { getSupabase } from "../supabase/server";
import { isEmote, isGame } from "./shared";
import type {
  FriendScores,
  PastGame,
  AnswerWay,
  Award,
  Battles,
  Debate,
  Game,
  MyRoom,
  ReactionKind,
  Room,
  RoomError,
  Score,
  Turn,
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
  // A game that this version does not have yet is left out.
  return (result?.data as MyRoom[] | null | undefined)?.filter(({ game }) => isGame(game)) ?? null;
}

/** Starts Book Hunt, or starts it again. Returns null when it worked. */
export async function startScribble(
  code: string,
  seconds: number,
  way: AnswerWay,
): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_scribble", {
    p_code: code,
    p_seconds: seconds,
    p_typing: way !== "pick",
    // Only sent when needed, so the other ways also work without its database file.
    ...(way === "say" && { p_voice: true }),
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

// Topic Battle. The database takes topics, words and scores only from someone
// who knows this key, so players cannot write their own.
const serverKey = () => {
  const key = process.env.BATTLE_JUDGE_KEY;
  if (!key) console.error("BATTLE_JUDGE_KEY is missing.");
  return key ?? "";
};

/** Starts a debate, or starts a new one. Returns null when it worked. */
export async function startTopic(
  code: string,
  topic: Debate["topic"],
): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_topic", {
    p_key: serverKey(),
    p_code: code,
    p_topic: topic,
  });
  if (result?.error) console.error("start_topic failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

/** Asks for a rematch. "topic" means everyone is ready and it needs a question. */
export async function askRematch(
  code: string,
  topic?: Debate["topic"],
): Promise<"ok" | "waiting" | "topic" | RoomError> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("rematch", {
    p_code: code,
    ...(topic && { p_key: serverKey(), p_topic: topic }),
  });
  if (result?.error) console.error("rematch failed:", result.error.message);
  return (result?.data as "ok" | "waiting" | "topic" | RoomError | null | undefined) ?? "failed";
}

/** Adds to what this player said. Returns whether it counted. */
export async function addWords(
  code: string,
  turn: Turn,
  text: string,
  typed: boolean,
) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("add_words", {
    p_key: serverKey(),
    p_code: code,
    p_turn: turn,
    p_text: text,
    p_typed: typed,
  });
  if (result?.error) console.error("add_words failed:", result.error.message);
  return result?.data === true;
}

/** This player has nothing more to say in this turn. Returns whether it worked. */
export async function finishTurn(code: string, turn: Turn) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("finish_turn", {
    p_code: code,
    p_turn: turn,
  });
  if (result?.error) console.error("finish_turn failed:", result.error.message);
  return Boolean(result && !result.error);
}

/**
 * What the AI says to someone who plays alone. An empty text asks to be the one
 * who writes it. Returns whether it worked.
 */
export async function setRival(code: string, text: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("set_rival", {
    p_key: serverKey(),
    p_code: code,
    p_text: text,
  });
  if (result?.error) console.error("set_rival failed:", result.error.message);
  return result?.data === true;
}

/** The words to score, or null if there is nothing to do right now. */
export async function claimDebate(code: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("claim_debate", {
    p_key: serverKey(),
    p_code: code,
  });
  if (result?.error) console.error("claim_debate failed:", result.error.message);
  return (result?.data ?? null) as {
    topic: string;
    /** What the AI said to someone who plays alone. */
    rival?: string;
    players: { id: string; talk: string; reply: string }[];
  } | null;
}

/** Saves the scores. Null says the AI failed, so it can be tried again. */
export async function saveVerdict(
  code: string,
  verdict: Record<string, Score> | null,
) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("save_verdict", {
    p_key: serverKey(),
    p_code: code,
    p_verdict: verdict,
  });
  if (result?.error) console.error("save_verdict failed:", result.error.message);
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

/** Your last games, newest first, or none if we could not ask. */
export async function getMyHistory(): Promise<PastGame[]> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("my_history");
  if (result?.error) console.error("my_history failed:", result.error.message);
  return ((result?.data as PastGame[] | null | undefined) ?? []).filter(({ game }) => isGame(game));
}

/** This week's best scores among friends. Null if we could not ask. */
export async function getFriendScores(): Promise<FriendScores | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("friend_scores");
  if (result?.error) console.error("friend_scores failed:", result.error.message);
  return (result?.data as FriendScores | null | undefined) ?? null;
}

/** Achievements, or none if we could not ask. */
export async function getMyAwards(): Promise<Award[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  // The legendary ones have a database file of their own, which may not have run.
  const results = await Promise.all([supabase.rpc("my_awards"), supabase.rpc("my_legends")]);
  return results.flatMap(({ data, error }) => {
    if (error) console.error("Achievements failed:", error.message);
    // One that this version does not have yet is left out.
    return ((data as Award[] | null) ?? []).filter(({ emote }) => isEmote(emote));
  });
}
