"use client";

import { useEffect, useState } from "react";
import { playerName, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import daylight from "./daylight.module.css";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import fun from "./fun.module.css";
import { beams } from "./scenes";
import { chirp, play } from "./sound";

const star = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const reach = i % 2 ? 104 : i % 4 ? 142 : 160;
  return `${Math.round(170 + reach * Math.cos(angle))} ${Math.round(170 + reach * Math.sin(angle))}`;
}).join("L");

/** You against your friend, once, when the second player comes in. A tap closes it. */
export function Versus({ room }: { room: Room }) {
  const { battle: t, auth } = useI18n().messages;
  const [stage, setStage] = useState<"" | "on" | "leaving">("");
  const seen = `versus-${room.code}-${room.players.map(({ id }) => id).sort().join()}`;

  useEffect(() => {
    const timers = [
      setTimeout(() => {
        try {
          if (sessionStorage.getItem(seen)) return;
          sessionStorage.setItem(seen, "1");
        } catch {
          // Private windows may refuse. Then it can show again.
        }
        setStage("on");
        play("drum");
        timers.push(
          setTimeout(() => chirp("dragon"), 1200),
          setTimeout(() => setStage("leaving"), 3600),
        );
      }),
    ];
    return () => timers.forEach(clearTimeout);
  }, [seen]);
  useEffect(() => {
    if (stage !== "leaving") return;
    const timer = setTimeout(() => setStage(""), 320);
    return () => clearTimeout(timer);
  }, [stage]);

  if (!stage) return null;
  // Everyone stands at the left on their own screen, with the same fighter on both.
  const both = room.players
    .map((player, seat) => ({ ...player, kind: seat ? ("quill" as const) : ("dragon" as const) }))
    .toSorted((a, b) => Number(b.me) - Number(a.me));

  return (
    <div
      onClick={() => setStage("leaving")}
      className={`${daylight.day} fixed inset-0 z-40 overflow-hidden bg-(--tint) font-serif font-medium text-ink ${css.set} ${stage === "leaving" ? fun.lift : ""}`}
    >
      <svg aria-hidden viewBox="0 0 1280 800" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path className="fill-surface" d={beams(960, 340, 16, 1300)} />
        <path className={`fill-accent stroke-ink ${css.half}`} strokeWidth={10} d="M-20-20H760L520 820H-20Z" />
      </svg>
      {both.map((player, i) => (
        <div key={player.id} className={`${css.hero} ${i ? css.right : ""}`}>
          <EmoteArt
            kind={player.kind}
            live
            className={`size-full ${i ? "-scale-x-100" : ""}`}
          />
        </div>
      ))}
      <p role="status" className="sr-only">
        {t.you} VS {playerName(both[1], auth.guestName)}
      </p>
      {/* As wide as the screen, so it slides in together with the half it stands on. */}
      <p aria-hidden className={`absolute bottom-[calc(12%+min(52vw,52vh))] left-0 w-full pr-[55%] pl-6 text-title text-on-accent lg:top-12 lg:bottom-auto lg:pl-16 lg:text-display ${css.half}`}>
        {t.you}
      </p>
      <p aria-hidden className="absolute top-8 right-6 line-clamp-2 max-w-[60%] pb-2 text-right text-title break-words lg:top-12 lg:right-16 lg:max-w-[40%] lg:text-display">
        {playerName(both[1], auth.guestName)}
      </p>
      <div aria-hidden className="absolute inset-0 grid place-items-center">
        <svg viewBox="0 0 340 340" className={`w-36 overflow-visible lg:w-72 ${css.bang}`}>
          <path className="fill-ink" d={`M${star}Z`} transform="translate(6 10)" />
          <path className="fill-surface stroke-ink" strokeWidth={7} strokeLinejoin="round" d={`M${star}Z`} />
          <text x={166} y={208} textAnchor="middle" fontSize={112} transform="rotate(-8 170 170)" className="fill-accent">
            VS
          </text>
        </svg>
      </div>
      <button
        type="button"
        className="absolute bottom-6 left-1/2 min-h-11 -translate-x-1/2 cursor-pointer rounded-control border-2 border-ink bg-surface px-6 font-sans"
      >
        {t.skip}
      </button>
    </div>
  );
}
