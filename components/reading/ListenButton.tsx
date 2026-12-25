"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { ask } from "./sarvam-client";
import { chunks } from "./speech";

type State = "idle" | "loading" | "playing";

/** Reads the page aloud, one piece after another. */
export function ListenButton({ text }: { text: () => string }) {
  const t = useI18n().messages.marks;
  const [state, setState] = useState<State>("idle");
  const [problem, setProblem] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  const clips = useRef(new Map<string, string>());
  // Goes up on every stop, so an older reading knows to give up.
  const run = useRef(0);

  const stop = () => {
    run.current += 1;
    player.current?.pause();
    setState("idle");
  };

  // Turning the page takes this button away, which stops the voice.
  useEffect(
    () => () => {
      run.current += 1;
      player.current?.pause();
    },
    [],
  );

  const play = async (parts: string[], index: number, mine: number) => {
    const part = parts[index];
    if (!part) return setState("idle");
    try {
      let clip = clips.current.get(part);
      if (!clip) {
        setState("loading");
        const { audio } = await ask<{ audio: string }>("/read/speak", {
          text: part,
        });
        clip = `data:audio/mpeg;base64,${audio}`;
        clips.current.set(part, clip);
      }
      if (run.current !== mine || !player.current) return;
      player.current.src = clip;
      player.current.onended = () => play(parts, index + 1, mine);
      await player.current.play();
      setState("playing");
    } catch (error) {
      if (run.current !== mine) return;
      setState("idle");
      setProblem(
        error instanceof Error && error.message === "no-key"
          ? t.listenNotSetUp
          : t.listenFailed,
      );
    }
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => {
          if (state !== "idle") return stop();
          setProblem("");
          player.current ??= new Audio();
          play(chunks(text(), 2000), 0, ++run.current);
        }}
        className="min-h-11 cursor-pointer px-4 font-medium text-accent"
      >
        {state === "idle"
          ? t.listen
          : state === "loading"
            ? t.preparingVoice
            : t.stopListening}
      </button>
      <p role="status" className="text-danger">
        {problem}
      </p>
    </div>
  );
}
