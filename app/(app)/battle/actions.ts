"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  askRematch,
  createBookRoom,
  createRoom,
  getRoom,
  joinRoom,
  leaveRoom,
  startGuess,
  startParty,
  startQuiz,
  startScribble,
  startStory,
} from "@/lib/battle/rooms";
import { makeRounds } from "@/lib/battle/prompts";
import { makeQuiz } from "@/lib/battle/quiz";
import { makeStory } from "@/lib/battle/story";
import {
  inviteCookie,
  isAnswerWay,
  isGame,
  isQuizBook,
  roundSeconds,
  toCode,
  type RoomError,
} from "@/lib/battle/shared";
import { enterAsGuest, getUser, requireUser } from "@/lib/session";

/** `code` is what they typed, sent back so the form keeps it. */
export type RoomForm = { error?: RoomError; code?: string };

export async function host(_: RoomForm, form: FormData): Promise<RoomForm> {
  if (!(await requireUser()).id) return { error: "needAccount" };
  const game = form.get("game");
  const book = form.get("book");
  const code =
    game === "book"
      ? isQuizBook(book) && (await createBookRoom(book))
      : isGame(game) && (await createRoom(game));
  if (!code) return { error: "failed" };
  redirect(`/battle/${code}`);
}

/** Opens a room for one and starts the game they picked. */
export async function solo(_: RoomForm, form: FormData): Promise<RoomForm> {
  if (!(await requireUser()).id) return { error: "needAccount" };
  const way = form.get("way");
  const book = form.get("book");
  const quiz = way === "book" && isQuizBook(book) ? makeQuiz(book) : null;
  if (way === "book" && !quiz) return { error: "failed" };
  const code = quiz
    ? await createBookRoom(String(book))
    : await createRoom(way === "topic" || way === "story" || way === "guess" ? way : "scribble");
  if (!code) return { error: "failed" };
  const error = quiz
    ? await startQuiz(code, quiz)
    : way === "topic"
      ? await startParty(code, makeRounds())
      : way === "story"
        ? await startStory(code, makeStory())
        : way === "guess"
          ? await startGuess(code)
          : await startScribble(code, roundSeconds[0], isAnswerWay(way) ? way : "pick");
  if (error) {
    await leaveRoom(code);
    return { error };
  }
  redirect(`/battle/${code}`);
}

/** For someone who opened an invite link without being logged in. */
export async function joinAsGuest(
  _: RoomForm,
  form: FormData,
): Promise<RoomForm> {
  const code = toCode(form.get("code"));
  if (!code || (!(await getUser()) && (await enterAsGuest())))
    return { error: "failed" };
  await joinRoom(code);
  // If the room is full or gone, its own page says so.
  redirect(`/battle/${code}`);
}

/** They log in first. The Battle screen then shows the room they came for. */
export async function rememberInvite(form: FormData) {
  const code = toCode(form.get("code"));
  if (code)
    (await cookies()).set(inviteCookie, code, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 3600,
    });
  redirect("/");
}

export async function join(_: RoomForm, form: FormData): Promise<RoomForm> {
  if (!(await requireUser()).id) return { error: "needAccount" };
  const typed = String(form.get("code") ?? "").slice(0, 20);
  const code = toCode(typed);
  const error = code ? await joinRoom(code) : "codeShape";
  if (error) return { error, code: typed };
  (await cookies()).delete(inviteCookie);
  redirect(`/battle/${code}`);
}

export async function leave(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  if (!code || !(await leaveRoom(code))) return { error: "failed" };
  redirect("/battle");
}

/** The players see the game start the next time their screen asks. */
export async function start(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  const seconds = roundSeconds.find((n) => n === Number(form.get("seconds")));
  const way = form.get("answer");
  if (!code || !seconds || !isAnswerWay(way)) return { error: "failed" };
  const error = await startScribble(code, seconds, way);
  return error ? { error } : {};
}

/** Five mystery books, the same for everyone. */
export async function startGuessing(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  const error = code ? await startGuess(code) : "failed";
  return error ? { error } : {};
}

/** Four rounds, with a prompt for everyone. */
export async function startTopic(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  const error = code ? await startParty(code, makeRounds()) : "failed";
  return error ? { error } : {};
}

/** A new opening, and a secret word for everyone. */
export async function startTelling(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  const error = code ? await startStory(code, makeStory()) : "failed";
  return error ? { error } : {};
}

/** New questions about the book that this room is reading. */
async function quizFor(code: string) {
  const room = await getRoom(code);
  return typeof room === "object" && room.reading ? makeQuiz(room.reading.book) : null;
}

/** The reading is over, or the host does not want to wait. */
export async function startReading(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  const quiz = code && (await quizFor(code));
  const error = quiz ? await startQuiz(code, quiz) : "failed";
  return error ? { error } : {};
}

/** Starts the same game again, once everyone who is here has asked for it. */
export async function rematch(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  if (!code) return { error: "failed" };
  let answer = await askRematch(code);
  if (answer === "topic") answer = await askRematch(code, makeRounds());
  else if (answer === "story") answer = await askRematch(code, makeStory());
  else if (answer === "book") {
    const quiz = await quizFor(code);
    if (quiz) answer = await askRematch(code, quiz);
  }
  if (answer === "ok" || answer === "waiting") return {};
  return { error: answer === "topic" || answer === "story" || answer === "book" ? "failed" : answer };
}
