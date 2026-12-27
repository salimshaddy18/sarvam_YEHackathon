"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  askRematch,
  createRoom,
  getRoom,
  joinRoom,
  leaveRoom,
  startScribble,
  startTopic,
} from "@/lib/battle/rooms";
import { makeTopic } from "@/lib/battle/judge";
import {
  inviteCookie,
  isAnswerWay,
  isGame,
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
  const code = isGame(game) && (await createRoom(game));
  if (!code) return { error: "failed" };
  redirect(`/battle/${code}`);
}

/** Opens a room for one and starts the game they picked. */
export async function solo(_: RoomForm, form: FormData): Promise<RoomForm> {
  if (!(await requireUser()).id) return { error: "needAccount" };
  const way = form.get("way");
  const debate = way === "topic";
  const topic = debate ? await pickTopic() : null;
  if (debate && !topic) return { error: "aiAway" };
  const code = await createRoom(debate ? "topic" : "scribble");
  if (!code) return { error: "failed" };
  const error = topic
    ? await startTopic(code, topic)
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

/** The AI sometimes needs a second try. */
const pickTopic = async () => (await makeTopic()) ?? (await makeTopic());

/** The AI picks a question, then both players get ready to talk. */
export async function startDebate(
  _: RoomForm,
  form: FormData,
): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  const room = code && (await getRoom(code));
  if (!room || typeof room === "string") return { error: "failed" };
  // The database checks this too. Asking first saves a call to the AI.
  if (!room.players.some((player) => player.me && player.host))
    return { error: "notHost" };
  if (room.status === "playing") return { error: "roomStarted" };
  const topic = await pickTopic();
  if (!topic) return { error: "aiAway" };
  const error = await startTopic(room.code, topic);
  return error ? { error } : {};
}

/** Starts the same game again, once everyone who is here has asked for it. */
export async function rematch(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  if (!code) return { error: "failed" };
  let answer = await askRematch(code);
  if (answer === "topic") {
    const topic = await pickTopic();
    if (!topic) return { error: "aiAway" };
    answer = await askRematch(code, topic);
  }
  if (answer === "ok" || answer === "waiting") return {};
  return { error: answer === "topic" ? "failed" : answer };
}
