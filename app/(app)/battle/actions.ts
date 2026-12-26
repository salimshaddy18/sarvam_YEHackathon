"use server";

import { redirect } from "next/navigation";
import { createRoom, joinRoom, leaveRoom } from "@/lib/battle/rooms";
import { isGame, toCode, type RoomError } from "@/lib/battle/shared";
import { requireUser } from "@/lib/session";

/** `code` is what they typed, sent back so the form keeps it. */
export type RoomForm = { error?: RoomError; code?: string };

export async function host(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const game = form.get("game");
  const code = isGame(game) && (await createRoom(game));
  if (!code) return { error: "failed" };
  redirect(`/battle/${code}`);
}

export async function join(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const typed = String(form.get("code") ?? "").slice(0, 20);
  const code = toCode(typed);
  const error = code ? await joinRoom(code) : "codeShape";
  if (error) return { error, code: typed };
  redirect(`/battle/${code}`);
}

export async function leave(_: RoomForm, form: FormData): Promise<RoomForm> {
  await requireUser();
  const code = toCode(form.get("code"));
  if (!code || !(await leaveRoom(code))) return { error: "failed" };
  redirect("/battle");
}
