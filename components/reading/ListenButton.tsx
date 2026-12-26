"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { isLanguage, languages, type Language } from "@/lib/i18n/languages";
import { ask } from "./sarvam-client";
import { chunks } from "./speech";
import { useStored } from "./storage";
import { moodOf, type Mood } from "./voices";

type State = "idle" | "loading" | "playing";

const anyLanguage = { code: "" };

const moodNames = {
  calm: "voiceCalm",
  story: "voiceStory",
  suspense: "voiceSuspense",
  adventure: "voiceAdventure",
  poetry: "voicePoetry",
  devotional: "voiceDevotional",
} as const satisfies Record<Mood, string>;

/** A moment of silence. Phones only let a page speak if a tap starts it. */
const silence =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

// Kept while the app is open, so hearing a page again costs nothing.
const clips = new Map<string, Promise<string>>();

function voiceFor(
  book: string,
  from: Language,
  language: Language,
  text: string,
) {
  const key = `${book}|${language}|${text}`;
  let clip = clips.get(key);
  if (!clip) {
    clip = ask<{ audio: string }>("/read/speak", {
      text,
      language,
      from,
      book,
    }).then(({ audio }) => `data:audio/mpeg;base64,${audio}`);
    clips.set(key, clip);
    clip.catch(() => clips.delete(key));
  }
  return clip;
}

/** Reads the page aloud, in the listener's language and the book's own tone. */
export function ListenButton({
  book,
  from,
  text,
}: {
  book: string;
  /** The language the book is written in. */
  from: Language;
  text: () => string;
}) {
  const { language: appLanguage, messages } = useI18n();
  const t = messages.marks;
  const [stored, saveStored] = useStored("bookedin:listen", anyLanguage);
  const language =
    stored && isLanguage(stored.code) ? stored.code : appLanguage;
  const [state, setState] = useState<State>("idle");
  const [problem, setProblem] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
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
      setState("loading");
      const clip = await voiceFor(book, from, language, part);
      if (run.current !== mine || !player.current) return;
      player.current.src = clip;
      player.current.onended = () => play(parts, index + 1, mine);
      await player.current.play();
      setState("playing");
      // Fetch the next piece now, so there is no gap between them.
      const next = parts[index + 1];
      if (next) voiceFor(book, from, language, next).catch(() => {});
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
      <div className="flex flex-wrap items-center justify-center gap-x-2 px-4">
        <button
          type="button"
          onClick={() => {
            if (state !== "idle") return stop();
            setProblem("");
            const audio = (player.current ??= new Audio());
            audio.onended = null;
            audio.src = silence;
            audio.play().catch(() => {});
            // A short first piece, so the voice starts soon.
            const [first, ...rest] = chunks(text(), 250);
            const parts = first ? [first, ...chunks(rest.join(" "), 900)] : [];
            play(parts, 0, ++run.current);
          }}
          className="min-h-11 cursor-pointer px-2 font-medium text-accent"
        >
          {state === "idle"
            ? t.listen
            : state === "loading"
              ? t.preparingVoice
              : t.stopListening}
        </button>
        <label className="flex items-center gap-2 text-muted">
          {t.listenIn}
          <select
            value={language}
            onChange={(event) => {
              stop();
              setProblem("");
              const code = event.target.value;
              saveStored(() => ({ code }));
            }}
            className="h-11 cursor-pointer rounded-control border border-line bg-surface px-2 text-ink"
          >
            {Object.entries(languages).map(([code, name]) => (
              <option key={code} value={code} lang={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-muted">{t[moodNames[moodOf(book)]]}</p>
      <p role="status" className="text-danger">
        {problem}
      </p>
    </div>
  );
}
