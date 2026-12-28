import "server-only";
import { cache } from "react";
import type { Language } from "../i18n/languages";
import { getSupabase } from "../supabase/server";
import type { Claim, PartyVerdict, StoryClaim, StoryVerdict } from "./judge";
import type { makeRounds } from "./prompts";
import type { makeQuiz } from "./quiz";
import type { makeStory } from "./story";
import { isEmote, isGame } from "./shared";
import type {
  FriendScores,
  PastGame,
  AnswerWay,
  Award,
  Battles,
  Catch,
  Game,
  MyRoom,
  ReactionKind,
  Room,
  RoomError,
  Title,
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

/** Starts Guess the Book, or starts it again. Returns null when it worked. */
export async function startGuess(code: string): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_guess", { p_code: code });
  if (result?.error) console.error("start_guess failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

/** One guess, or a skip without a title. Both open the next clue. */
export async function guessBook(
  code: string,
  round: number,
  clues: number,
  title: number | null,
): Promise<Verdict> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("guess_book", {
    p_code: code,
    p_round: round,
    p_clues: clues,
    p_title: title,
  });
  if (result?.error) console.error("guess_book failed:", result.error.message);
  return (result?.data as Verdict | null | undefined) ?? "failed";
}

/** Every book to search in, or null if we could not ask. */
export async function getTitles(): Promise<Title[] | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("guess_titles");
  if (result?.error) console.error("guess_titles failed:", result.error.message);
  return (result?.data as Title[] | null | undefined) ?? null;
}

// Topic Battle. The database takes prompts, words and scores only from someone
// who knows this key, so players cannot write their own.
const serverKey = () => {
  const key = process.env.BATTLE_JUDGE_KEY;
  if (!key) console.error("BATTLE_JUDGE_KEY is missing.");
  return key ?? "";
};

type Rounds = ReturnType<typeof makeRounds>;
type Plot = ReturnType<typeof makeStory>;
type Questions = NonNullable<ReturnType<typeof makeQuiz>>;

/** Starts Topic Battle, or starts it again. Returns null when it worked. */
export async function startParty(code: string, rounds: Rounds): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_party", {
    p_key: serverKey(),
    p_code: code,
    p_rounds: rounds,
  });
  if (result?.error) console.error("start_party failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

type RematchAnswer = "ok" | "waiting" | "topic" | "story" | "book" | RoomError;

/** Asks for a rematch. The name of a game means that everyone is ready, and
 * that it needs new prompts, a new story or new questions. */
export async function askRematch(code: string, content?: Rounds | Plot | Questions): Promise<RematchAnswer> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("rematch", {
    p_code: code,
    ...(content && { p_key: serverKey(), p_topic: content }),
  });
  if (result?.error) console.error("rematch failed:", result.error.message);
  return (result?.data as RematchAnswer | null | undefined) ?? "failed";
}

/** Adds to what this player said. Returns whether it counted. */
export async function addWords(
  code: string,
  round: number,
  text: string,
  typed: boolean,
  language: Language,
) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("say_party", {
    p_key: serverKey(),
    p_code: code,
    p_number: round,
    p_text: text,
    p_typed: typed,
    p_language: language,
  });
  if (result?.error) console.error("say_party failed:", result.error.message);
  return result?.data === true;
}

/** This player has nothing more to say in this round. Returns whether it worked. */
export async function finishTurn(code: string, round: number) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("finish_party", { p_code: code, p_number: round });
  if (result?.error) console.error("finish_party failed:", result.error.message);
  return Boolean(result && !result.error);
}

/** Votes for the best answer. Returns whether it counted. */
export async function voteFor(code: string, round: number, player: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("vote_party", {
    p_code: code,
    p_number: round,
    p_vote: player,
  });
  if (result?.error) console.error("vote_party failed:", result.error.message);
  return result?.data === true;
}

/** The answers to score, or null if there is nothing to do right now. */
export async function claimParty(code: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("claim_party", { p_key: serverKey(), p_code: code });
  if (result?.error) console.error("claim_party failed:", result.error.message);
  return (result?.data ?? null) as Claim | null;
}

/** Saves the points and the joke. Null says the AI failed, so it can be tried again. */
export async function saveParty(code: string, round: number, verdict: PartyVerdict | null) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("save_party", {
    p_key: serverKey(),
    p_code: code,
    p_number: round,
    p_verdict: verdict,
  });
  if (result?.error) console.error("save_party failed:", result.error.message);
}

/** Starts the story game, or starts it again. Returns null when it worked. */
export async function startStory(code: string, story: Plot): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_story", {
    p_key: serverKey(),
    p_code: code,
    p_story: story,
  });
  if (result?.error) console.error("start_story failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

/** Adds to the story, if it is this player's turn. Returns whether it counted. */
export async function addToStory(
  code: string,
  turn: number,
  text: string,
  typed: boolean,
  language: Language,
) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("say_story", {
    p_key: serverKey(),
    p_code: code,
    p_turn: turn,
    p_text: text,
    p_typed: typed,
    p_language: language,
  });
  if (result?.error) console.error("say_story failed:", result.error.message);
  return result?.data === true;
}

/** Ends this player's turn early. Returns whether it worked. */
export async function finishStoryTurn(code: string, turn: number) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("finish_story", { p_code: code, p_turn: turn });
  if (result?.error) console.error("finish_story failed:", result.error.message);
  return Boolean(result && !result.error);
}

/** "Caught you!" on one word of the story. */
export async function catchWord(code: string, turn: number, spot: number): Promise<Catch> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("catch_story", { p_code: code, p_turn: turn, p_spot: spot });
  if (result?.error) console.error("catch_story failed:", result.error.message);
  return (result?.data as Catch | null | undefined) ?? "failed";
}

/** The story to review, or null if there is nothing to do right now. */
export async function claimStory(code: string) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("claim_story", { p_key: serverKey(), p_code: code });
  if (result?.error) console.error("claim_story failed:", result.error.message);
  return (result?.data ?? null) as StoryClaim | null;
}

/** Saves the review. Null says the AI failed, so it can be tried again. */
export async function saveStory(code: string, verdict: StoryVerdict | null) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("save_story", {
    p_key: serverKey(),
    p_code: code,
    p_verdict: verdict,
  });
  if (result?.error) console.error("save_story failed:", result.error.message);
}

/** Another game for the same room. Null if it worked. */
export async function changeGame(code: string, game: Game, book: string | null): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("choose_game", { p_key: serverKey(), p_code: code, p_game: game, p_book: book });
  if (result?.error) console.error("choose_game failed:", result.error.message);
  return result?.data === "ok" ? null : ((result?.data ?? "failed") as RoomError);
}

/** Starts the questions about the book. Returns null when it worked. */
export async function startQuiz(code: string, quiz: Questions): Promise<RoomError | null> {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("start_quiz", {
    p_key: serverKey(),
    p_code: code,
    p_quiz: quiz,
  });
  if (result?.error) console.error("start_quiz failed:", result.error.message);
  if (!result?.data) return "failed";
  return result.data === "ok" ? null : (result.data as RoomError);
}

/** Picks one of the four answers. Returns whether it counted. */
export async function pickAnswer(code: string, number: number, choice: number) {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("pick_quiz", {
    p_code: code,
    p_number: number,
    p_choice: choice,
  });
  if (result?.error) console.error("pick_quiz failed:", result.error.message);
  return result?.data === true;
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
export const getMyBattles = cache(async (): Promise<Battles | null> => {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("my_battles");
  if (result?.error) console.error("my_battles failed:", result.error.message);
  return (result?.data as Battles | null | undefined) ?? null;
});

/** Your last games, newest first, or none if we could not ask. */
export const getMyHistory = cache(async (): Promise<PastGame[]> => {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("my_history");
  if (result?.error) console.error("my_history failed:", result.error.message);
  return ((result?.data as PastGame[] | null | undefined) ?? []).filter(({ game }) => isGame(game));
});

/** This week's best scores among friends. Null if we could not ask. */
export const getFriendScores = cache(async (): Promise<FriendScores | null> => {
  const supabase = await getSupabase();
  const result = await supabase?.rpc("friend_scores");
  if (result?.error) console.error("friend_scores failed:", result.error.message);
  return (result?.data as FriendScores | null | undefined) ?? null;
});

/** Achievements, or none if we could not ask. */
export const getMyAwards = cache(async (): Promise<Award[]> => {
  const supabase = await getSupabase();
  if (!supabase) return [];
  // The legendary ones have a database file of their own, which may not have run.
  const results = await Promise.all([supabase.rpc("my_awards"), supabase.rpc("my_legends")]);
  return results.flatMap(({ data, error }) => {
    if (error) console.error("Achievements failed:", error.message);
    // One that this version does not have yet is left out.
    return ((data as Award[] | null) ?? []).filter(({ emote }) => isEmote(emote));
  });
});
