"use client";

import { useActionState, useRef, useState } from "react";
import { host, solo } from "@/app/(app)/battle/actions";
import { Cover } from "@/components/library/Cover";
import type { Book } from "@/lib/books";
import { answerWays, games, type AnswerWay, type Crew, type Game } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import daylight from "./daylight.module.css";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import { Backdrop, Scene, SideCurtain, Valance } from "./scenes";
import { SoundButton } from "./SoundButton";
import { play } from "./sound";
import { useAct } from "./useAct";

/** Who stands for each game where its whole scene would be too small. */
const faces: Record<Game, Crew> = {
  scribble: "lamp",
  topic: "mug",
  story: "paper",
  guess: "globe",
  book: "clock",
};

type Shelf = Pick<Book, "slug" | "cover" | "title" | "author">[];

/** Two or more buttons in one frame, with one of them chosen. */
function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-control border border-line bg-surface p-1">
      {options.map(([option, name]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className="min-h-11 min-w-0 flex-1 cursor-pointer rounded-cover px-3 py-1 font-medium text-balance transition-colors duration-(--fast) aria-pressed:bg-accent/12 aria-pressed:text-accent"
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** A shelf to take one book from. */
function BookPicker({ shelf }: { shelf: Shelf }) {
  const t = useI18n().messages.battle;
  const [slug, setSlug] = useState(shelf[0]?.slug);
  const book = shelf.find((one) => one.slug === slug);
  return (
    <fieldset className="min-w-0 lg:order-last lg:col-span-2">
      <legend className="font-medium">{t.reading.pick}</legend>
      <div className="-mx-6 flex items-end gap-4 overflow-x-auto px-6 pt-3 pb-3 lg:mx-0 lg:grid lg:grid-cols-10 lg:overflow-visible lg:px-0">
        {shelf.map((one) => (
          <label
            key={one.slug}
            className="relative block w-20 shrink-0 cursor-pointer rounded-cover transition-transform duration-(--base) ease-glide has-checked:-translate-y-1 has-checked:outline-3 has-checked:outline-offset-3 has-checked:outline-accent has-focus-visible:outline-ink lg:w-auto"
          >
            <input
              type="radio"
              name="book"
              value={one.slug}
              checked={one.slug === slug}
              onChange={() => setSlug(one.slug)}
              className="sr-only"
            />
            <Cover book={one} />
            <span className="sr-only">{one.title}</span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="font-serif text-section font-medium text-balance">
        {book?.title}
        <span className="block font-sans text-sm font-normal text-muted">{book?.author}</span>
      </p>
    </fieldset>
  );
}

/** The stage: pick a game, then play it with friends or alone. */
export function Arena({ shelf }: { /** The books to read and play together. */ shelf: Shelf }) {
  const t = useI18n().messages.battle;
  const [game, setGame] = useState<Game>("scribble");
  const [company, setCompany] = useState<"friends" | "alone">("friends");
  const [way, setWay] = useState<AnswerWay>("pick");
  const [hosted, hostAction, hosting] = useActionState(host, {});
  const [started, soloAction, starting] = useActionState(solo, {});
  const { acting, perform, as } = useAct();
  const stage = useRef<HTMLElement>(null);

  const alone = company === "alone";
  const pending = hosting || starting;
  const { error } = alone ? started : hosted;

  return (
    <>
      <div className={`${daylight.day} text-ink ${css.set}`}>
        <section ref={stage} className={`${css.stage} ${pending ? css.shut : ""}`}>
          <Backdrop />
          <SideCurtain className={css.side} />
          <SideCurtain className={`${css.side} ${css.right}`} />
          <Valance className={css.valance} />
          <h1
            className={`rounded-control bg-surface px-4 pt-2 pb-3 text-center font-serif text-section font-medium text-balance sm:text-title lg:px-8 lg:text-display ${css.sign}`}
          >
            {t.title}
          </h1>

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
          <div className={css.show}>
            <Scene key={game} game={game} words={t.arena} />
          </div>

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
          <div className="absolute top-3 right-3 z-10 rounded-full sm:top-6 border-2 border-ink bg-surface lg:right-6">
            <SoundButton inline />
          </div>
        </section>

        <div aria-hidden className="relative z-10 flex h-6 justify-around border-y-4 border-ink bg-(--wood)">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="-mt-3 size-6 rounded-t-full border-4 border-ink bg-surface" />
          ))}
        </div>
      </div>

      <section className="flex flex-col gap-4 px-6 pt-4 sm:gap-8 sm:pt-6 lg:gap-12">
        {/* Above the button on phones, so every game is on the first screen. */}
        <div
          role="group"
          aria-label={t.arena.pickGame}
          className="mx-auto grid w-full max-w-[1000px] grid-cols-5 gap-3 lg:order-last lg:gap-6"
        >
          {games.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={game === option}
              onClick={() => setGame(option)}
              className={`grid cursor-pointer content-start gap-2 rounded-r-control rounded-l-[4px] bg-surface p-1 text-center text-ink sm:pb-3 lg:gap-3 lg:p-2 lg:pb-4 aria-pressed:bg-accent aria-pressed:text-on-accent ${css.cover}`}
            >
              <span
                aria-hidden
                className={`grid aspect-square place-items-center overflow-hidden rounded-[4px] bg-(--tint) lg:aspect-[5/4] lg:px-3 ${daylight.day} ${css.set}`}
              >
                <EmoteArt key={`${game === option}`} kind={faces[option]} live={game === option} className="size-5/6 lg:hidden" />
                <span className="hidden w-full lg:block">
                  <Scene still game={option} words={t.arena} />
                </span>
              </span>
              <span className="grid min-h-12 max-w-full place-items-center font-serif text-sm font-medium text-balance max-sm:sr-only lg:min-h-16 lg:text-section">
                {t.games[option].name}
              </span>
            </button>
          ))}
        </div>
        <form
          action={alone ? soloAction : hostAction}
          onSubmit={() => {
            play("drum");
            stage.current?.scrollIntoView({
              block: "nearest",
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            });
          }}
          className="mx-auto grid w-full max-w-[960px] gap-3 lg:gap-6 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16"
        >
          <input type="hidden" name="game" value={game} />
          <input type="hidden" name="way" value={game === "scribble" ? way : game} />
          <div aria-live="polite" className="min-w-0">
            <h2 className="font-serif text-section font-medium sm:text-title">{t.games[game].name}</h2>
            <p className="mt-1 max-w-[46ch] lg:mt-2 text-muted">
              {alone
                ? t.solo[game === "scribble" ? way : game]
                : t.games[game].about}
            </p>
          </div>
          {game === "book" && <BookPicker shelf={shelf} />}
          <div className="grid gap-3 sm:gap-4 lg:w-96">
            <Choice
              label={t.arena.who}
              options={[
                ["friends", t.arena.friends],
                ["alone", t.arena.alone],
              ]}
              value={company}
              onChange={setCompany}
            />
            {alone && game === "scribble" && (
              <Choice
                label={t.answerBy}
                options={answerWays.map((option) => [option, t[option]] as const)}
                value={way}
                onChange={setWay}
              />
            )}
            <button
              disabled={pending}
              className={`min-h-14 sm:min-h-16 cursor-pointer rounded-control bg-accent px-6 py-2 font-serif text-title font-medium text-balance text-on-accent disabled:cursor-default ${css.big}`}
            >
              {t.arena.battle}
            </button>
            {error && !pending && (
              <p role="alert" className="text-danger">
                {t.errors[error]}
              </p>
            )}
          </div>
        </form>
      </section>
    </>
  );
}
