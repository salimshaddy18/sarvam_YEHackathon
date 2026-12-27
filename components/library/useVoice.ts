"use client";

import { useEffect, useRef, useState } from "react";
import { ask } from "@/components/reading/sarvam-client";
import { chunks } from "@/components/reading/speech";
import type { Mood } from "@/components/reading/voices";
import type { Language } from "@/lib/i18n/languages";

/** A moment of silence. Phones only let a page speak if a tap starts it. */
const silence =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

type Clip = { audio: string };

// Kept while the app is open, so hearing something again costs nothing.
const clips = new Map<string, Promise<Clip>>();

function clipOf(id: string, load: () => Promise<Clip>) {
  let clip = clips.get(id);
  if (!clip) {
    clip = load();
    clips.set(id, clip);
    clip.catch(() => clips.delete(id));
  }
  return clip;
}

/** A short text in its own language. */
export const speak =
  (text: string, language: Language, mood: Mood = "warm") =>
  async () => {
    // Sarvam takes about 1000 letters at a time.
    const parts = await Promise.all(
      chunks(text, 900).map((part) =>
        ask<Clip>("/read/speak", {
          text: part,
          language,
          from: language,
          mood,
        }),
      ),
    );
    // Pieces of mp3 can simply follow one another.
    return { audio: btoa(parts.map(({ audio }) => atob(audio)).join("")) };
  };

/** Only one voice speaks at a time. */
let silenceOther: (() => void) | null = null;

/** Plays one mp3 from our server. `id` names it, so it loads only once. */
export function useVoice() {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  // Goes up on every stop, so an older reading knows to give up.
  const run = useRef(0);

  const stop = () => {
    run.current += 1;
    player.current?.pause();
    setState("idle");
  };

  useEffect(
    () => () => {
      run.current += 1;
      player.current?.pause();
    },
    [],
  );

  async function toggle(id: string, load: () => Promise<Clip>) {
    if (state !== "idle") return stop();
    silenceOther?.();
    silenceOther = stop;
    const mine = ++run.current;
    setFailed(false);
    setState("loading");
    const audio = (player.current ??= new Audio());
    audio.onended = null;
    audio.src = silence;
    audio.play().catch(() => {});
    try {
      const { audio: sound } = await clipOf(id, load);
      if (run.current !== mine) return;
      audio.src = `data:audio/mpeg;base64,${sound}`;
      audio.onended = () => setState("idle");
      await audio.play();
      if (run.current === mine) setState("playing");
    } catch {
      if (run.current !== mine) return;
      setState("idle");
      setFailed(true);
    }
  }

  return { state, failed, toggle, stop };
}
