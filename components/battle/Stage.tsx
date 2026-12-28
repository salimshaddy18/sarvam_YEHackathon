"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Crew, Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import css from "./arena.module.css";
import daylight from "./daylight.module.css";
import { EmoteArt } from "./Emote";
import fun from "./fun.module.css";
import { Lineup } from "./Lineup";
import { Backdrop, SideCurtain, Valance, type Place } from "./scenes";
import { SoundButton } from "./SoundButton";

/** A plain board for text, a form or a message. */
export const panel = "rounded-control border-3 border-ink bg-surface p-3 lg:p-4";

/** The stage a game is played on, from edge to edge: everyone's scores, a
 * hanging sign, and the game itself. The curtain is shut until it starts. */
export function Stage({
  room,
  number,
  of,
  label,
  title,
  shut = false,
  dim = false,
  busy = false,
  place,
  done,
  front,
  children,
}: {
  room: Room;
  number: number;
  of: number;
  /** Instead of "Round 1 of 5". */
  label?: string;
  /** On the sign. */
  title: string;
  shut?: boolean;
  /** The lights go down, but for one spot in the middle. */
  dim?: boolean;
  /** You have a lot to do, so on phones the scores make room for it. */
  busy?: boolean;
  /** What is behind it all. */
  place?: Place;
  /** Ids of those who are ready. */
  done?: string[];
  /** What stands at the very front, along the edge. */
  front?: ReactNode;
  children: ReactNode;
}) {
  const t = useI18n().messages.battle;
  const top = useRef<HTMLElement>(null);
  // Small screens need all their height for the game, so the page header goes.
  useEffect(() => {
    if (matchMedia("(max-width: 1023px)").matches)
      top.current?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
  }, [shut]);
  return (
    <section
      ref={top}
      data-wide
      className={`-mt-6 text-ink lg:-mt-10 ${daylight.day} ${css.set} ${css.page} ${css.room} ${shut ? css.shut : ""}`}
    >
      <Backdrop place={place} />
      <svg
        aria-hidden
        viewBox="0 0 1000 700"
        preserveAspectRatio="none"
        className={`${css.dark} ${dim ? "" : "opacity-0"}`}
      >
        <path className="fill-ink" fillRule="evenodd" opacity={0.82} d="M0 0H1000V700H0ZM420 0L170 620Q500 740 830 620L580 0Z" />
      </svg>
      <SideCurtain className={css.side} />
      <SideCurtain className={`${css.side} ${css.right}`} />
      <div aria-hidden className={css.drape} />
      <div aria-hidden className={`${css.drape} ${css.right}`} />
      <Valance className={css.valance} />
      <div className="relative z-10 mx-auto w-full max-w-[1120px] flex-1 px-4 pt-10 pb-2 lg:px-6 lg:pt-12 lg:pb-6">
        <div className="absolute top-3 right-4 rounded-full border-2 border-ink bg-surface lg:right-6">
          <SoundButton inline />
        </div>
        <Lineup
          room={room}
          done={done}
          className={`px-12 ${shut ? "invisible" : ""} ${busy ? "max-lg:hidden" : ""} ${dim || ((place === "night" || place === "show") && !shut) ? "rounded-control bg-surface" : ""}`}
        />
        <div className="mt-3 text-center">
          <div key={`${number}${shut}`} className={`rounded-control bg-surface px-4 py-1 lg:px-8 lg:py-2 ${css.board}`}>
            <p className="flex items-center justify-center gap-2 text-sm text-muted">
              {label ?? fill(t.roundOf, { round: number, rounds: of })}
              {/* The last round counts double. */}
              {!label && number === of && (
                <span className="-rotate-2 bg-highlight px-2 font-medium text-ink">{t.double}</span>
              )}
            </p>
            <h1 aria-live="polite" className="font-serif text-section font-medium text-balance break-words lg:text-title">
              {title}
            </h1>
          </div>
        </div>
        {children}
      </div>
      {front}
    </section>
  );
}

/** The game in the middle, a character who talks at the left, and what you
 * collect at the right. On phones those two stand below it. */
export function Play({
  kind,
  mood,
  says,
  aside,
  children,
}: {
  kind: Crew;
  mood?: "glad" | "sad" | "tense";
  /** A few words for the bubble. Screen readers hear them somewhere else. */
  says: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`mt-2 lg:mt-3 ${css.play}`}>
      <div className={`min-w-0 ${css.main}`}>{children}</div>
      <div aria-hidden className={css.keeper}>
        <span key={kind} className={css.arrive}>
          <span
            key={says}
            className={`block ${mood === "glad" ? fun.hop : mood ? fun.shake : ""}`}
          >
            <EmoteArt kind={kind} live className="size-20 lg:size-40" />
          </span>
        </span>
        <span
          key={`${says}!`}
          className={`rounded-sheet bg-surface px-3 py-1 font-serif text-sm font-medium text-balance lg:text-base ${css.bubble}`}
        >
          {says}
        </span>
      </div>
      {aside && <div className={css.aside}>{aside}</div>}
    </div>
  );
}

const row: Crew[] = ["mug", "globe", "clock", "pencil", "eraser"];

/** The front row. They peek over the edge of the stage and enjoy themselves. */
export function Audience({
  mood = "calm",
  says,
  at,
}: {
  mood?: "calm" | "tense" | "clap" | "laugh";
  /** One of them calls this out. */
  says?: string;
  /** When this changes, they do it all again. */
  at: string | number;
}) {
  return (
    <div aria-hidden className={`mx-auto flex w-full max-w-[800px] justify-around px-4 ${css.front} ${mood === "laugh" ? css.popup : ""}`}>
      {row.map((kind, i) => (
        <span key={kind} className={`relative ${i > 2 ? "max-lg:hidden" : ""}`}>
          <span
            key={`${mood}${at}`}
            className={`block ${mood === "calm" ? "" : mood === "tense" ? fun.shake : fun.hop}`}
            style={{ animationDelay: `${i * 90}ms`, animationIterationCount: mood === "laugh" ? 4 : mood === "clap" ? 2 : 1 }}
          >
            <EmoteArt kind={kind} live className="-mb-5 block size-16 lg:-mb-7 lg:size-24" />
          </span>
          {/* Everyone laughs, but one voice is enough for the rest. */}
          {says && (mood === "laugh" ? i % 2 === 0 : i === 1) && (
            <span
              key={`${says}${at}`}
              className={`absolute bottom-full left-1/2 w-max -translate-x-1/2 ${i === 4 ? "max-lg:hidden" : ""}`}
            >
              <span
                className={`block rounded-sheet bg-surface px-3 py-1 font-serif text-sm font-medium lg:text-base ${css.bubble}`}
                style={{ animationDelay: `${i * 160}ms` }}
              >
                {says}
              </span>
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

/** Something that flies here from where it stood, once. */
export function Landing({ from, className, children }: { from: string; className?: string; children: ReactNode }) {
  const here = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const start = document.getElementById(from)?.getBoundingClientRect();
    if (!here.current || !start || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const end = here.current.getBoundingClientRect();
    const x = start.x + start.width / 2 - end.x - end.width / 2;
    const y = start.y + start.height / 2 - end.y - end.height / 2;
    const big = start.width / end.width;
    here.current.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${big})` },
        { transform: `translate(${x * 0.6}px, ${y * 0.6 - 60}px) scale(${1 + (big - 1) * 0.6}) rotate(-12deg)`, offset: 0.45 },
        { transform: "none" },
      ],
      { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [from]);
  return (
    <li ref={here} className={className}>
      {children}
    </li>
  );
}
