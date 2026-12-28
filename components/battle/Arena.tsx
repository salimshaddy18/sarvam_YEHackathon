"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { host } from "@/app/(app)/battle/actions";
import { faces, type MyRoom } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import daylight from "./daylight.module.css";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import { JoinForm } from "./JoinForm";
import { Backdrop, SideCurtain, Valance } from "./scenes";
import { SoundButton } from "./SoundButton";
import { play } from "./sound";
import { useAct } from "./useAct";

const hostSteadily = steady(host, () => ({ error: "failed" }));

/** The stage, and the three ways in: a room, a game alone, or a friend's code. */
export function Arena({ rooms }: { /** The ones they can go back to. */ rooms: MyRoom[] }) {
  const t = useI18n().messages.battle;
  const [{ error }, action, pending] = useActionState(hostSteadily, {});
  const { acting, perform, as } = useAct();
  const stage = useRef<HTMLElement>(null);

  return (
    <div className={`${daylight.day} text-ink ${css.set}`}>
      <section ref={stage} className={`${css.stage} ${css.hall} ${pending ? css.shut : ""}`}>
        <Backdrop />
        <SideCurtain className={css.side} />
        <SideCurtain className={`${css.side} ${css.right}`} />
        <Valance className={css.valance} />

        <div className={`rounded-control bg-surface px-4 pt-1 pb-2 text-center sm:pt-2 sm:pb-3 lg:px-8 ${css.sign}`}>
          <h1 className="font-serif text-section font-medium text-balance sm:text-title lg:text-display">{t.title}</h1>
          <p className="text-sm text-balance text-muted max-sm:sr-only sm:mt-1 lg:text-base">{t.arena.pitch}</p>
        </div>

        <div className="relative z-5 mx-auto mt-4 grid w-full max-w-[720px] gap-4 px-4 sm:mt-6 lg:mt-4 lg:gap-3">
          <form
            action={action}
            onSubmit={() => {
              play("drum");
              stage.current?.scrollIntoView({
                block: "nearest",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
              });
            }}
            className="grid grid-cols-2 gap-3 sm:gap-6"
          >
            <Way name={t.arena.create} about={t.arena.createAbout} pending={pending} main>
              <EmoteArt kind="mug" className="-mr-2 size-12 sm:size-18" />
              <EmoteArt kind="lamp" className="z-1 size-16 sm:size-22" />
              <EmoteArt kind="globe" className="-ml-2 size-12 sm:size-18" />
            </Way>
            <Way name={t.arena.alone} about={t.arena.aloneAbout} pending={pending} value="alone">
              <EmoteArt kind="clock" className="size-16 sm:size-20" />
            </Way>
            {error && !pending && (
              <p role="alert" className="col-span-2 rounded-control bg-surface px-4 py-2 text-center text-danger">
                {t.errors[error]}
              </p>
            )}
          </form>
          <JoinForm />
          {rooms.length > 0 && (
            <nav aria-label={t.yourRooms} className="flex flex-wrap items-center justify-center gap-2">
              <span aria-hidden className="rounded-full bg-surface px-3 py-1 text-sm font-medium">
                {t.yourRooms}
              </span>
              {rooms.slice(0, 3).map((room) => (
                <Link
                  key={room.code}
                  href={`/battle/${room.code}`}
                  transitionTypes={["forward"]}
                  aria-label={`${room.code}, ${t.games[room.game].name}`}
                  className="flex h-11 items-center gap-1 rounded-full border-2 border-ink bg-surface pr-4 pl-2 font-serif font-medium transition-colors duration-(--fast) hover:text-accent"
                >
                  <EmoteArt kind={faces[room.game]} className="size-8" />
                  {room.code}
                </Link>
              ))}
            </nav>
          )}
        </div>

        {(["pencil", "eraser"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-label={t.arena[kind]}
            onClick={() => perform(kind, kind)}
            className={`${css.fighter} ${kind === "eraser" ? css.right : ""}`}
          >
            {acting === kind && (
              <span aria-hidden className={`rounded-sheet bg-surface px-3 py-1 font-serif font-medium ${css.say}`}>
                {t.arena[kind]}
              </span>
            )}
            <EmoteArt
              key={as(kind).key} live={as(kind).live}
              kind={kind}
              className={`size-full ${kind === "eraser" ? "-scale-x-100" : ""}`}
            />
          </button>
        ))}

        <div aria-hidden className={css.drape} />
        <div aria-hidden className={`${css.drape} ${css.right}`} />
        <div role="status" className={`${css.pass} ${pending ? "" : "pointer-events-none"}`}>
          {pending && (
            <p
              className={`-rotate-2 rounded-sheet border-4 border-ink bg-surface px-8 py-6 text-center font-serif text-title font-medium text-balance ${css.drop}`}
            >
              {t.opening}
            </p>
          )}
        </div>
        <div className="absolute top-3 right-3 z-10 rounded-full border-2 border-ink bg-surface sm:top-6 lg:right-6">
          <SoundButton inline />
        </div>
      </section>
    </div>
  );
}

/** A big card to press, with someone on it who is looking forward to playing. */
function Way({
  name,
  about,
  value,
  pending,
  main = false,
  children,
}: {
  name: string;
  about: string;
  value?: string;
  pending: boolean;
  main?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      name="company"
      value={value}
      disabled={pending}
      className={`grid min-w-0 cursor-pointer grid-rows-[auto_1fr] rounded-sheet border-4 border-ink p-1 text-center disabled:cursor-default sm:p-2 ${css.way} ${main ? "bg-accent text-on-accent" : "bg-surface text-ink"}`}
    >
      <span
        aria-hidden
        className="flex h-18 items-end justify-center overflow-hidden rounded-control bg-(--tint) sm:h-24 lg:h-22"
      >
        {children}
      </span>
      <span className="grid content-center gap-1 px-1 py-2 lg:py-3">
        <span className="font-serif text-book leading-normal font-medium text-balance sm:text-title">{name}</span>
        <span className={`text-sm text-balance ${main ? "" : "text-muted"}`}>{about}</span>
      </span>
    </button>
  );
}
