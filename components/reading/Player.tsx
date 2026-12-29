"use client";

import { Loader, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { getAudio } from "./audio";

/** A moment of silence. Phones only let a page speak if a tap starts it. */
const silence =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

/** Only one recording plays at a time. */
let quietOther: (() => void) | null = null;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/**
 * Plays a recording, in the app's own look. Give it a new key when it should
 * play something else.
 */
export function Player({
  id,
  writer,
  seconds,
  voice,
}: {
  id: string;
  writer?: string;
  /** How long the recording is. Browsers often cannot tell. */
  seconds: number;
  /** Fetches another voice to hear instead: the address of its sound. */
  voice?: () => Promise<string>;
}) {
  const t = useI18n().messages.marks;
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  /** Not known for another voice until it has loaded. */
  const [length, setLength] = useState(voice ? 0 : seconds);
  const sound = useRef<HTMLAudioElement | null>(null);
  const ready = useRef(false);
  const made = useRef("");
  // Goes up on every stop, so an older start knows to give up.
  const run = useRef(0);

  const pause = () => {
    run.current += 1;
    sound.current?.pause();
    setState("idle");
  };

  useEffect(
    () => () => {
      run.current += 1;
      sound.current?.pause();
      if (made.current) URL.revokeObjectURL(made.current);
    },
    [],
  );

  async function address() {
    if (voice) return voice();
    const audio = await getAudio(id, writer);
    if (!audio) throw new Error("The recording is gone");
    return (made.current ||= URL.createObjectURL(audio));
  }

  async function toggle() {
    if (state !== "idle") return pause();
    quietOther?.();
    quietOther = pause;
    const mine = ++run.current;
    setFailed(false);
    const audio = (sound.current ??= new Audio());
    try {
      if (!ready.current) {
        setState("loading");
        audio.src = silence;
        audio.play().catch(() => {});
        const from = await address();
        if (run.current !== mine) return;
        audio.src = from;
        ready.current = true;
        audio.ontimeupdate = () => setTime(audio.currentTime);
        audio.ondurationchange = () => {
          if (Number.isFinite(audio.duration)) setLength(audio.duration);
        };
        audio.onended = () => {
          audio.currentTime = 0;
          setTime(0);
          setState("idle");
        };
      }
      await audio.play();
      if (run.current === mine) setState("playing");
    } catch {
      if (run.current !== mine) return;
      setState("idle");
      setFailed(true);
    }
  }

  const Icon = { idle: Play, loading: Loader, playing: Pause }[state];
  const end = Math.max(length, time);
  const part = end ? time / end : 0;

  return (
    <div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={
            {
              idle: t.play,
              loading: t.preparingVoice,
              playing: t.pause,
            }[state]
          }
          onClick={toggle}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-accent text-accent transition-transform duration-(--fast) ease-glide active:scale-[0.98]"
        >
          <Icon aria-hidden size={18} strokeWidth={1.5} />
        </button>
        <div className="relative h-11 min-w-0 flex-1">
          <div
            aria-hidden
            className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden bg-line"
          >
            <div
              className="h-full origin-left bg-accent"
              style={{ transform: `scaleX(${part})` }}
            />
          </div>
          <input
            type="range"
            aria-label={t.position}
            aria-valuetext={clock(time)}
            min={0}
            max={end || 1}
            step={0.1}
            value={time}
            onChange={(event) => {
              const to = Number(event.target.value);
              if (!ready.current || !sound.current) return;
              sound.current.currentTime = to;
              setTime(to);
            }}
            className="page-slider absolute inset-0 w-full cursor-pointer"
          />
        </div>
        <span aria-hidden className="shrink-0 text-sm text-muted tabular-nums">
          {clock(time)}
          {end > 0 && ` / ${clock(end)}`}
        </span>
      </div>
      <p role="status" className="text-sm text-danger">
        {failed && t.playFailed}
      </p>
    </div>
  );
}
