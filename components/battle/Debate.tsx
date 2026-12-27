"use client";

import { Mic } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  playerName,
  turnSeconds,
  type Award,
  type Debate as State,
  type Room,
  type Turn,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { EmoteArt } from "./Emote";
import css from "./fun.module.css";
import type { SendSticker } from "./Reactions";
import { Listening } from "./Listening";
import { record } from "./recorder";
import { Tray } from "./Scribble";
import { TimeBar, useTimeLeft } from "./TimeBar";

/** A Topic Battle while it is played: talk, read, reply, wait for the scores. */
export function Debate({
  room,
  debate,
  offset,
  refresh,
  react,
  awards,
}: {
  room: Room;
  debate: State;
  offset: number;
  refresh: () => void;
  /** Sends a sticker. Missing when nobody else is here. */
  react?: SendSticker;
  awards: Award[];
}) {
  const { language, messages } = useI18n();
  const { battle, auth } = messages;
  const t = battle.debate;
  const { code } = room;
  const { phase, changesAt } = debate;
  const left = useTimeLeft(changesAt, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);

  const turn: Turn = phase === "reply" || phase === "judge" ? 2 : 1;
  const me = room.players.find((player) => player.me);
  const other = room.players.find((player) => !player.me);
  /** Then the AI takes the other side. */
  const alone = !other;
  const name = other ? playerName(other, auth.guestName) : "";
  const wordsOf = (id: string | undefined, of: Turn) =>
    debate.words.find((words) => words.by === id && words.turn === of)?.text ?? "";

  const [way, setWay] = useState<"talk" | "type" | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<"allowMic" | "notHeard" | null>(null);
  /** The last turn this player ended here, before the server knows. */
  const [closed, setClosed] = useState(0);
  const typed = useRef<HTMLTextAreaElement>(null);
  const stop = useRef<(() => Promise<void>) | null>(null);

  const speaking = phase === "talk" || phase === "reply";
  const finished = closed >= turn || debate.done.includes(me?.id ?? "");
  const open = speaking && !finished && left !== 0;

  // Leaving the game turns the microphone off.
  useEffect(
    () => () => stream?.getTracks().forEach((track) => track.stop()),
    [stream],
  );

  const useMic = async () => {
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
      body.set("turn", String(turn));
      body.set(what, value);
      const ok = await fetch(`/battle/${code}/speak`, { method: "POST", body }).then(
        (response) => response.ok,
        () => false,
      );
      setProblem(ok ? null : "notHeard");
      refresh();
      return ok;
    },
    [code, turn, refresh],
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
  const late = useRef<{ turn: Turn; sent: Promise<boolean> } | null>(null);
  useEffect(() => {
    if (!typing || late.current?.turn === turn) return;
    const timer = setTimeout(
      () => (late.current = { turn, sent: sendTyped() }),
      Math.max(0, changesAt - Date.now() - offset - 150),
    );
    return () => clearTimeout(timer);
  }, [typing, sendTyped, changesAt, offset, turn]);

  const sayDone = useCallback(async () => {
    await fetch(`/battle/${code}/done`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ turn }),
    }).catch(() => {});
    refresh();
  }, [code, turn, refresh]);

  // Playing alone: once the talk is in, the AI answers it.
  const wantsRival = alone && phase === "read" && debate.rival === null;
  useEffect(() => {
    if (!wantsRival) return;
    Promise.all([stop.current?.(), late.current?.sent])
      .then(() => fetch(`/battle/${code}/rival`, { method: "POST" }))
      .catch(() => {})
      .finally(refresh);
  }, [wantsRival, code, refresh]);

  // Once the last words are in, the scoring does not have to wait for more.
  const judging = phase === "judge";
  useEffect(() => {
    if (judging) Promise.all([stop.current?.(), late.current?.sent]).then(sayDone);
  }, [judging, sayDone]);

  const finish = async () => {
    if (way === "type" && !(await sendTyped())) return;
    setClosed(turn);
    if (way === "talk") await stop.current?.();
    await sayDone();
  };

  // Either screen can ask for the scores. The server lets one through.
  const [asked, setAsked] = useState(0);
  const { ready } = debate;
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    fetch(`/battle/${code}/judge`, { method: "POST" })
      .catch(() => {})
      .finally(() => {
        refresh();
        // If the AI failed, this asks again.
        timer = setTimeout(() => setAsked((times) => times + 1), 1500);
      });
    return () => clearTimeout(timer);
  }, [ready, code, refresh, asked]);

  const pickWay = (
    <div className="mt-6 grid gap-2 sm:grid-cols-2">
      <Button type="button" onClick={useMic} className="gap-2">
        <Mic aria-hidden size={20} strokeWidth={1.5} />
        {t.useMic}
      </Button>
      <Button type="button" variant="quiet" onClick={() => setWay("type")}>
        {t.typeInstead}
      </Button>
    </div>
  );

  return (
    <>
      <div className="text-center">
        <p className="text-sm text-muted">{t.question}</p>
        <h1
          className={`${css.stamp} mt-2 inline-block border-b-[3px] border-double border-line px-4 pb-2 font-serif text-section font-medium text-balance lg:text-title`}
        >
          {debate.topic[language]}
        </h1>
      </div>

      {phase === "ready" && (
        <>
          <div className="mt-4 flex items-end justify-center gap-4">
            <EmoteArt kind="laugh" live className="size-20" />
            <p
              role="timer"
              aria-label={fill(battle.startsIn, { seconds })}
              className="font-serif text-display font-medium text-accent tabular-nums"
            >
              <span key={seconds} className={`inline-block ${css.stamp}`}>
                {seconds}
              </span>
            </p>
            <EmoteArt kind="fire" live className="size-20" />
          </div>
          <p className="mt-2 text-center text-balance text-muted">
            {way === "talk" ? t.micReady : way === "type" ? t.typeReady : alone ? t.howLongAlone : t.howLong}
          </p>
          {!way && pickWay}
        </>
      )}

      {speaking && (
        <>
          <TimeBar left={left} seconds={turnSeconds[turn]} />
          <p className="mt-4 text-center font-serif text-section font-medium text-balance">
            {turn === 1
              ? t.talkNow
              : other
                ? fill(t.replyNow, { name })
                : debate.rival
                  ? t.replyRival
                  : t.noRival}
          </p>
          {turn === 2 && other && <Quote name={name} text={wordsOf(other.id, 1)} short />}
          {turn === 2 && alone && debate.rival && (
            <Quote name={t.rival} text={debate.rival} short />
          )}
          {finished ? (
            <div className="mt-6 text-center">
              <EmoteArt kind="clap" live className="size-24" />
              <p role="status" className="text-muted">
                {name && fill(t.waiting, { name })}
              </p>
            </div>
          ) : !way ? (
            pickWay
          ) : (
            <>
              {way === "talk" ? (
                stream && <Listening stream={stream}>{t.listening}</Listening>
              ) : (
                <textarea
                  key={turn}
                  ref={typed}
                  aria-label={t.yourWords}
                  placeholder={t.yourWords}
                  autoFocus
                  readOnly={left === 0}
                  maxLength={1500}
                  rows={5}
                  className="mt-4 w-full rounded-control border border-muted bg-surface px-4 py-3 text-ink"
                />
              )}
              <Button type="button" onClick={finish} disabled={left === 0} className="mt-4 w-full">
                {t.finish}
              </Button>
            </>
          )}
          {way === "talk" && (
            <p aria-live="polite" className="mt-4 break-words">
              {wordsOf(me?.id, turn)}
            </p>
          )}
          {finished && react && <Tray send={react} awards={awards} />}
        </>
      )}

      {phase === "read" && (
        <>
          <p role="timer" className="mt-2 text-center text-muted tabular-nums">
            {fill(t.replyIn, { seconds })}
          </p>
          {other && <Quote name={name} text={wordsOf(other.id, 1)} />}
          {alone &&
            (debate.rival ? (
              <Quote name={t.rival} text={debate.rival} />
            ) : (
              <div className="mt-4 text-center">
                <EmoteArt kind="wow" live className="size-24" />
                <p role="status" className="text-muted">
                  {t.rivalThinks}
                </p>
              </div>
            ))}
          <Quote name={battle.you} text={wordsOf(me?.id, 1)} />
          {react && <Tray send={react} awards={awards} />}
        </>
      )}

      {phase === "judge" && (
        <div className="mt-6 text-center">
          <EmoteArt kind="wow" live className="size-32" />
          <p role="status" className="mt-2 font-serif text-section font-medium text-balance">
            {alone ? t.judgingAlone : t.judging}
          </p>
          {react && <Tray send={react} awards={awards} />}
        </div>
      )}

      <p role="alert" className="mt-4 text-center text-sm text-danger">
        {problem && t[problem]}
      </p>
    </>
  );
}

/** Someone's strongest sentence, marked like a line in a book. */
export function BestLine({ name, text }: { name?: string; text: string }) {
  const t = useI18n().messages.battle.debate;
  return (
    <figure className="rise mt-6">
      <figcaption className="text-sm font-medium">
        {name ? `${name} · ${t.bestLine}` : t.bestLine}
      </figcaption>
      <blockquote className="mt-1 font-serif break-words">
        <span className="bg-highlight box-decoration-clone px-1 text-ink">{text}</span>
      </blockquote>
    </figure>
  );
}

/** What someone said, like a passage in a book. */
export function Quote({
  name,
  text,
  short = false,
}: {
  name: string;
  text: string;
  /** Scrolls when it is long, so what comes after it stays in view. */
  short?: boolean;
}) {
  const t = useI18n().messages.battle.debate;
  return (
    <figure className="mt-6">
      <figcaption className="text-sm font-medium">{name}</figcaption>
      <blockquote
        tabIndex={short ? 0 : undefined}
        className={`mt-1 border-l-2 border-accent pl-4 break-words ${text ? "font-serif" : "text-muted"} ${short ? "max-h-24 overflow-y-auto" : ""}`}
      >
        {text || t.saidNothing}
      </blockquote>
    </figure>
  );
}
