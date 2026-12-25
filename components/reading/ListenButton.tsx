"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ask } from "./sarvam-client";

type State = "idle" | "loading" | "playing";

/** Reads the page aloud, one paragraph after another. */
export function ListenButton({ paragraphs }: { paragraphs: string[] }) {
  const [state, setState] = useState<State>("idle");
  const [problem, setProblem] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  const clips = useRef(new Map<number, string>());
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

  const play = async (index: number, mine: number) => {
    if (index >= paragraphs.length) return setState("idle");
    try {
      let clip = clips.current.get(index);
      if (!clip) {
        setState("loading");
        const { audio } = await ask<{ audio: string }>("/read/speak", {
          text: paragraphs[index],
        });
        clip = `data:audio/mpeg;base64,${audio}`;
        clips.current.set(index, clip);
      }
      if (run.current !== mine || !player.current) return;
      player.current.src = clip;
      player.current.onended = () => play(index + 1, mine);
      await player.current.play();
      setState("playing");
    } catch (error) {
      if (run.current !== mine) return;
      setState("idle");
      setProblem(
        error instanceof Error && error.message === "no-key"
          ? "Read aloud is not set up yet."
          : "The page could not be read aloud. Tap to try again.",
      );
    }
  };

  return (
    <div className="text-center">
      <Button
        variant="quiet"
        type="button"
        onClick={() => {
          if (state !== "idle") return stop();
          setProblem("");
          player.current ??= new Audio();
          play(0, ++run.current);
        }}
      >
        {state === "idle"
          ? "Listen to this page"
          : state === "loading"
            ? "Preparing the voice…"
            : "Stop listening"}
      </Button>
      <p role="status" className="mt-1 text-sm text-danger">
        {problem}
      </p>
    </div>
  );
}
