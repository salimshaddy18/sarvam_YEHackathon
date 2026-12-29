"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Select } from "@/components/ui/Select";
import { useI18n } from "@/lib/i18n/client";
import {
  isLanguage,
  languageOptions,
  type Language,
} from "@/lib/i18n/languages";
import { ask } from "./sarvam-client";
import { chunks } from "./speech";
import { useStored } from "./storage";
import type { BookMood } from "./voices";

type State = "idle" | "loading" | "playing";

const anyLanguage = { code: "" };

const moodNames = {
  calm: "voiceCalm",
  story: "voiceStory",
  suspense: "voiceSuspense",
  adventure: "voiceAdventure",
  poetry: "voicePoetry",
  devotional: "voiceDevotional",
} as const satisfies Record<BookMood, string>;

/** A moment of silence. Phones only let a page speak if a tap starts it. */
const silence =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

// Kept while the app is open, so hearing a page again costs nothing.
const clips = new Map<string, Promise<string>>();

function voiceFor(
  mood: BookMood,
  from: Language,
  language: Language,
  text: string,
) {
  const key = `${mood}|${language}|${text}`;
  let clip = clips.get(key);
  if (!clip) {
    clip = ask<{ audio: string }>("/read/speak", {
      text,
      language,
      from,
      mood,
    }).then(({ audio }) => `data:audio/mpeg;base64,${audio}`);
    clips.set(key, clip);
    clip.catch(() => clips.delete(key));
  }
  return clip;
}

/** The language they listen in. The app's own until they choose another. */
function useListenLanguage() {
  const { language: appLanguage } = useI18n();
  const [stored, saveStored] = useStored("bookedin:listen", anyLanguage);
  const language =
    stored && isLanguage(stored.code) ? stored.code : appLanguage;
  return [
    language,
    (code: string) => {
      saveStored(() => ({ code }));
    },
  ] as const;
}

/** The language to listen in, and the kind of voice this book gets. */
export function ListenChoices({
  mood,
  className = "",
}: {
  mood: BookMood;
  className?: string;
}) {
  const t = useI18n().messages.marks;
  const [language, setLanguage] = useListenLanguage();
  return (
    <div className={className}>
      <div className="flex items-center gap-2 text-muted">
        <span aria-hidden className="max-sm:hidden">
          {t.listenIn}
        </span>
        <Select
          label={t.listenIn}
          value={language}
          options={languageOptions}
          onChange={setLanguage}
        />
      </div>
      <p className="text-muted max-sm:hidden">{t[moodNames[mood]]}</p>
    </div>
  );
}

type Listening = {
  mood: BookMood;
  /** The language the book is written in. */
  from: Language;
  /** The page they are on, and the last one there is. */
  page: number;
  last: number;
  textOf: (page: number) => Promise<string>;
  /** Whether the page begins on the screen now. */
  shows: (page: number) => boolean;
  /** Turns to a page. */
  show: (page: number) => void;
};

/**
 * Reads aloud in the listener's language and the book's own tone, page after
 * page. If they turn the page themselves, the voice goes along.
 */
export function ListenButton(props: Listening) {
  const [language] = useListenLanguage();
  // Another language is another voice, so the old one stops.
  return <Voice key={language} language={language} {...props} />;
}

function Voice({
  language,
  ...props
}: Listening & { language: Language }) {
  const { mood, from, page } = props;
  const t = useI18n().messages.marks;
  const [state, setState] = useState<State>("idle");
  const [problem, setProblem] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  // Goes up on every stop, so an older reading knows to give up.
  const run = useRef(0);
  /** The page being read, or null while it is quiet. */
  const reading = useRef<number | null>(null);
  // A reading goes on for many pages, so it asks for the book as it is now.
  const book = useRef(props);
  useEffect(() => {
    book.current = props;
  });

  const stop = () => {
    run.current += 1;
    reading.current = null;
    player.current?.pause();
    setState("idle");
  };

  // Leaving the book stops the voice.
  useEffect(
    () => () => {
      run.current += 1;
      player.current?.pause();
    },
    [],
  );

  const play = async (parts: string[], index: number, mine: number) => {
    const part = parts[index];
    if (!part) return begin((reading.current ?? 0) + 1, mine);
    try {
      setState("loading");
      const clip = await voiceFor(mood, from, language, part);
      if (run.current !== mine || !player.current) return;
      player.current.src = clip;
      player.current.onended = () => play(parts, index + 1, mine);
      await player.current.play();
      setState("playing");
      // Fetch the next piece now, so there is no gap between them.
      const next = parts[index + 1];
      if (next) voiceFor(mood, from, language, next).catch(() => {});
    } catch (error) {
      if (run.current !== mine) return;
      reading.current = null;
      setState("idle");
      setProblem(
        error instanceof Error && error.message === "no-key"
          ? t.listenNotSetUp
          : t.listenFailed,
      );
    }
  };

  const begin = async (n: number, mine: number) => {
    if (n > book.current.last) return stop();
    reading.current = n;
    setState("loading");
    if (!book.current.shows(n)) book.current.show(n);
    const text = await book.current.textOf(n).catch(() => null);
    if (run.current !== mine) return;
    if (text === null) {
      stop();
      return setProblem(t.listenFailed);
    }
    // A short first piece, so the voice starts soon.
    const [first, ...rest] = chunks(text, 250);
    play(first ? [first, ...chunks(rest.join(" "), 900)] : [], 0, mine);
  };

  // They turned the page themselves. Wait until they settle on one.
  const follow = useEffectEvent(() => {
    if (reading.current === null || book.current.shows(reading.current)) return;
    const mine = ++run.current;
    // No page at all, so coming back to the old one also starts it again.
    reading.current = 0;
    player.current?.pause();
    setState("loading");
    return setTimeout(() => {
      if (run.current === mine) begin(page, mine);
    }, 700);
  });
  useEffect(() => {
    const timer = follow();
    return () => clearTimeout(timer);
  }, [page]);

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (state !== "idle") return stop();
          setProblem("");
          const audio = (player.current ??= new Audio());
          audio.onended = null;
          audio.src = silence;
          audio.play().catch(() => {});
          begin(page, ++run.current);
        }}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-line px-2 sm:px-3 text-left font-medium text-accent transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
      >
        {state === "idle" ? (
          <Volume2
            aria-hidden
            size={20}
            strokeWidth={1.5}
            className="shrink-0"
          />
        ) : (
          <Square
            aria-hidden
            size={20}
            strokeWidth={1.5}
            className="shrink-0"
          />
        )}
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
