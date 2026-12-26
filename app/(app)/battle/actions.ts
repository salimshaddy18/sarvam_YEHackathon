"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createRoom,
  joinRoom,
  leaveRoom,
  startScribble,
} from "@/lib/battle/rooms";
import {
  inviteCookie,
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

/** Opens a room for one and starts it. */
export async function solo(): Promise<RoomForm> {
  if (!(await requireUser()).id) return { error: "needAccount" };
  const code = await createRoom("scribble");
  if (!code) return { error: "failed" };
  const error = await startScribble(code, roundSeconds[0], false);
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
  if (!code || !seconds) return { error: "failed" };
  const error = await startScribble(
    code,
    seconds,
    form.get("answer") === "type",
  );
  return error ? { error } : {};
}
