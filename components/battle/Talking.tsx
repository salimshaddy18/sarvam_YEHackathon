"use client";

import { Mic } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { Listening } from "./Listening";
import { record } from "./recorder";

// Talking or typing against the clock, for Topic Battle and the story game.

/** Asks for the AI's points when they are due. Every screen asks, and the
 * server lets one through. */
export function useJudge(
  code: string,
  ready: boolean,
  refresh: () => void,
  game: "topic" | "story" = "topic",
) {
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    fetch(`/battle/${code}/judge${game === "story" ? "?story" : ""}`, { method: "POST" })
      .catch(() => {})
      .finally(() => {
        refresh();
        // If the AI failed, this asks again.
        timer = setTimeout(() => setAsked((times) => times + 1), 1500);
      });
    return () => clearTimeout(timer);
  }, [ready, code, game, refresh, asked]);
}

export type Talking = ReturnType<typeof useTalk>;

/** The microphone or the keyboard, and sending what they said. */
export function useTalk({
  code,
  game = "topic",
  number,
  phase,
  done,
  changesAt,
  offset,
  left,
  refresh,
}: {
  code: string;
  game?: "topic" | "story";
  /** The round, or the turn. */
  number: number;
  /** "settle" waits for the last words. Null when it is not their turn to talk. */
  phase: "talk" | "settle" | null;
  /** The server knows that they are finished. */
  done: boolean;
  changesAt: number;
  offset: number;
  left: number | null;
  refresh: () => void;
}) {
  const query = game === "story" ? "?story" : "";
  const [way, setWay] = useState<"talk" | "type" | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<"allowMic" | "notHeard" | null>(null);
  /** The last round this player ended here, before the server knows. */
  const [closed, setClosed] = useState(0);
  const typed = useRef<HTMLTextAreaElement>(null);
  const stop = useRef<(() => Promise<void>) | null>(null);
  const finished = closed >= number || done;
  const open = phase === "talk" && !finished && left !== 0;

  // Leaving the game turns the microphone off.
  useEffect(
    () => () => stream?.getTracks().forEach((track) => track.stop()),
    [stream],
  );

  const turnOn = async () => {
    setProblem(null);
    try {
      setStream(stream ?? (await navigator.mediaDevices.getUserMedia({ audio: true })));
      setWay("talk");
    } catch {
      setProblem("allowMic");
    }
  };

  const post = useCallback(
    async (what: "audio" | "text", value: Blob | string) => {
      const body = new FormData();
      body.set("round", String(number));
      body.set(what, value);
      const ok = await fetch(`/battle/${code}/speak${query}`, { method: "POST", body }).then(
        (response) => response.ok,
        () => false,
      );
      setProblem(ok ? null : "notHeard");
      refresh();
      return ok;
    },
    [code, query, number, refresh],
  );

  const recording = open && way === "talk" && stream !== null;
  useEffect(() => {
    if (!recording || !stream) return;
    const end = record(stream, async (audio) => void (await post("audio", audio)));
    stop.current = end;
    return () => void end();
  }, [recording, stream, post]);

  const sendTyped = useCallback(async () => {
    const text = typed.current?.value.trim();
    return text ? post("text", text) : true;
  }, [post]);

  // Whatever is typed when the time runs out still counts, once.
  const typing = open && way === "type";
  const late = useRef<{ number: number; sent: Promise<boolean> } | null>(null);
  useEffect(() => {
    if (!typing || late.current?.number === number) return;
    const timer = setTimeout(
      () => (late.current = { number, sent: sendTyped() }),
      Math.max(0, changesAt - Date.now() - offset - 150),
    );
    return () => clearTimeout(timer);
  }, [typing, sendTyped, changesAt, offset, number]);

  const sayDone = useCallback(async () => {
    await fetch(`/battle/${code}/done${query}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ round: number }),
    }).catch(() => {});
    refresh();
  }, [code, query, number, refresh]);

  // Once the last words are in, nobody has to wait for more.
  const settling = phase === "settle";
  useEffect(() => {
    if (settling) Promise.all([stop.current?.(), late.current?.sent]).then(sayDone);
  }, [settling, sayDone]);

  const finish = async () => {
    if (way === "type" && !(await sendTyped())) return;
    setClosed(number);
    if (way === "talk") await stop.current?.();
    await sayDone();
  };

  return { way, stream, problem, typed, finished, turnOn, type: () => setWay("type"), finish, sayDone };
}

/** Microphone or keyboard. */
export function PickWay({ mic }: { mic: Talking }) {
  const t = useI18n().messages.battle.debate;
  return (
    <div className="mt-6 grid gap-2 sm:grid-cols-2">
      <Button type="button" onClick={mic.turnOn} className="gap-2">
        <Mic aria-hidden size={20} strokeWidth={1.5} />
        {t.useMic}
      </Button>
      <Button type="button" variant="quiet" onClick={mic.type}>
        {t.typeInstead}
      </Button>
    </div>
  );
}

/** The microphone level or the text box, while the time runs. */
export function Answer({
  mic: { way, stream, typed, finish, ...mic },
  number,
  left,
  label,
}: {
  mic: Talking;
  number: number;
  left: number | null;
  label: string;
}) {
  const { party: t, debate } = useI18n().messages.battle;
  if (!way) return <PickWay mic={{ way, stream, typed, finish, ...mic }} />;
  return (
    <>
      {way === "talk" ? (
        stream && <Listening stream={stream}>{t.listening}</Listening>
      ) : (
        <textarea
          key={number}
          ref={typed}
          aria-label={label}
          placeholder={label}
          autoFocus
          readOnly={left === 0}
          maxLength={600}
          rows={3}
          className="mt-4 w-full rounded-control border border-muted bg-surface px-4 py-3 text-ink"
        />
      )}
      <Button type="button" onClick={finish} disabled={left === 0} className="mt-4 w-full">
        {debate.finish}
      </Button>
    </>
  );
}
