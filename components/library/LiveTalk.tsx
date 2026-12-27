"use client";

import { Hand, Mic, MicOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ask } from "@/components/reading/sarvam-client";
import type { Book } from "@/lib/books";
import type { Said } from "@/lib/books/talk";
import { useI18n } from "@/lib/i18n/client";
import type { Language } from "@/lib/i18n/languages";
import { BookBuddy } from "./BookBuddy";
import css from "./buddy.module.css";
import { startLive, type Live, type LivePhase } from "./live";

/**
 * Talking aloud with the book, hands free. What is said also goes into the
 * chat, so it is all there afterwards.
 */
export function LiveTalk({
  book,
  name,
  sound,
  language,
  hello,
  said,
  onSay,
  onEnd,
}: {
  book: Pick<Book, "slug" | "title" | "author" | "cover">;
  /** Who they are talking to. */
  name: string;
  /** The voice they speak with. */
  sound: string;
  language: Language;
  /** Said aloud first, when the talk is new. */
  hello: string;
  said: Said[];
  /** Adds a line to the chat, and gives the answer. */
  onSay: (text: string) => Promise<string | null>;
  onEnd: (problem?: "noMic") => void;
}) {
  const { messages } = useI18n();
  const t = messages.talk;
  const [phase, setPhase] = useState<LivePhase>("starting");
  const [muted, setMuted] = useState(false);
  const [problem, setProblem] = useState<"notHeard" | "noVoice" | null>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const live = useRef<Live | null>(null);
  // The talk outlives many renders, so it asks for the newest ones.
  const now = useRef({ onSay, onEnd });
  useEffect(() => {
    now.current = { onSay, onEnd };
  });
  // These stay as they were when it began. Nobody can change them meanwhile.
  const [first] = useState({
    slug: book.slug,
    language,
    sound,
    hello: said.length === 0 ? hello : null,
  });

  useEffect(() => {
    let gone = false;
    startLive({
      hear: async (audio) => {
        const form = new FormData();
        form.set("audio", audio, "talk.wav");
        const response = await fetch(`/api/books/${first.slug}/hear`, {
          method: "POST",
          body: form,
        });
        if (!response.ok) throw new Error();
        return (await response.json()).heard;
      },
      reply: (text) => now.current.onSay(text),
      voice: async (text) =>
        (
          await ask<{ audio: string }>("/read/speak", {
            text,
            language: first.language,
            from: first.language,
            mood: first.sound,
            live: true,
          })
        ).audio,
      onPhase: setPhase,
      onLevel: (level) =>
        ring.current?.style.setProperty("--level", level.toFixed(2)),
      onProblem: setProblem,
      onIdle: () => now.current.onEnd(),
    })
      .then((started) => {
        if (gone) return started.end();
        live.current = started;
        if (first.hello) started.say(first.hello);
      })
      .catch(() => {
        if (!gone) now.current.onEnd("noMic");
      });
    // The microphone never stays on in a tab nobody is looking at.
    const leave = () => {
      if (document.hidden) now.current.onEnd();
    };
    document.addEventListener("visibilitychange", leave);
    return () => {
      gone = true;
      live.current?.end();
      live.current = null;
      document.removeEventListener("visibilitychange", leave);
    };
  }, [first]);

  const mine = said.findLast((line) => line.mine)?.text;
  const last = said.at(-1);
  const theirs = last ? (last.mine ? null : last.text) : hello;
  const status =
    muted && phase !== "speaking" && phase !== "thinking"
      ? t.live.muted
      : t.live[phase];

  return (
    <div className="flex min-h-[60dvh] flex-col items-center text-center lg:min-h-[calc(100dvh-120px)]">
      <div className="relative mt-2 w-24 lg:mt-6 lg:w-44">
        <span
          ref={ring}
          aria-hidden
          className={`${css.ring} ${phase === "speaking" ? "bg-highlight" : "bg-accent"}`}
        />
        <BookBuddy
          book={book}
          mood={
            phase === "speaking"
              ? "talking"
              : phase === "thinking"
                ? "thinking"
                : "idle"
          }
        />
      </div>
      <p
        lang={language}
        className="mt-4 font-serif text-section lg:mt-8 font-medium break-words"
      >
        {name}
      </p>
      <p role="status" className="mt-1 text-accent">
        {status}
      </p>
      <p className="text-sm text-muted lg:min-h-5">
        {problem === "notHeard"
          ? t.problems.notHeard
          : problem === "noVoice" && messages.author.hearFailed}
      </p>

      <div
        lang={language}
        className="my-2 flex w-full lg:my-4 flex-1 flex-col justify-center gap-3"
      >
        {mine && <p className="text-sm break-words text-muted">{mine}</p>}
        {theirs && (
          <p
            key={theirs}
            className="rise font-serif text-base break-words lg:text-book"
          >
            {theirs}
          </p>
        )}
      </div>

      <div className="sticky -bottom-6 -mx-6 -mb-6 w-[calc(100%+48px)] bg-surface px-6 pt-3 pb-4">
        <div className="flex justify-center gap-6">
          <Control
            label={muted ? t.live.unmute : t.live.mute}
            pressed={muted}
            onClick={() => {
              live.current?.mute(!muted);
              setMuted(!muted);
            }}
          >
            {muted ? (
              <MicOff aria-hidden size={24} strokeWidth={1.5} />
            ) : (
              <Mic aria-hidden size={24} strokeWidth={1.5} />
            )}
          </Control>
          <Control
            label={t.live.interrupt}
            disabled={phase !== "speaking"}
            onClick={() => live.current?.interrupt()}
          >
            <Hand aria-hidden size={24} strokeWidth={1.5} />
          </Control>
          <Control label={t.live.end} danger onClick={() => onEnd()}>
            <X aria-hidden size={24} strokeWidth={1.5} />
          </Control>
        </div>
        {/* On phones the words need the room. The chat says it too. */}
        <p className="mt-3 text-sm text-muted max-lg:hidden">{t.byAi}</p>
      </div>
    </div>
  );
}

function Control({
  label,
  pressed,
  danger = false,
  children,
  ...props
}: {
  label: string;
  pressed?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      {...props}
      className="group flex w-20 cursor-pointer flex-col items-center gap-1 text-sm disabled:cursor-default disabled:opacity-60"
    >
      <span
        className={`grid size-14 place-items-center rounded-sheet border transition-transform duration-(--fast) ease-glide group-active:scale-[0.98] ${danger ? "border-danger text-danger" : "border-line text-accent group-aria-pressed:border-accent"}`}
      >
        {children}
      </span>
      {label}
    </button>
  );
}
