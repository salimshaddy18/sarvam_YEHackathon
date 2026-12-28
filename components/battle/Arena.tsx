"use client";

import { BookOpen, Lightbulb, MessagesSquare, Search, VenetianMask } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { host, solo } from "@/app/(app)/battle/actions";
import { Cover } from "@/components/library/Cover";
import type { Book } from "@/lib/books";
import { answerWays, games, type AnswerWay, type Game } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import daylight from "./daylight.module.css";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import { beams, Scene, SideCurtain, Valance } from "./scenes";
import { SoundButton } from "./SoundButton";
import { play } from "./sound";
import { useAct } from "./useAct";

const covers = {
  scribble: Search,
  topic: MessagesSquare,
  story: VenetianMask,
  guess: Lightbulb,
  book: BookOpen,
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
          <svg aria-hidden viewBox="0 0 1280 670" preserveAspectRatio="xMidYMid slice" className={css.sun}>
            <path className="fill-(--tint)" d="M0 0H1280V670H0Z" />
            <path className="fill-surface" d={beams(640, 400, 18, 1000)} />
            <circle cx={640} cy={400} r={215} strokeWidth={4} className="fill-paper stroke-ink" />
            {/* In the evening the lights behind the fighters go down. */}
            <path className="fill-(--shade)" d="M0 0H1280V670H0Z" />
          </svg>
          <svg aria-hidden viewBox="0 0 1280 160" preserveAspectRatio="none" className={css.floor}>
            <path className="fill-(--wood)" d="M0 0H1280V160H0Z" />
            <path
              className="fill-none stroke-ink"
              strokeWidth={3}
              opacity={0.45}
              d="M0 42H1280M0 96H1280M180 0L140 42M470 0L450 42M810 0L830 42M1100 0L1140 42M320 42L270 96M640 42V96M960 42L1010 96M110 96L40 160M500 96L470 160M780 96L810 160M1170 96L1240 160"
            />
          </svg>
          <SideCurtain className={css.side} />
          <SideCurtain className={`${css.side} ${css.right}`} />
          <Valance className={css.valance} />
          <h1
            className={`rounded-control bg-surface px-4 pt-2 pb-3 text-center font-serif text-title font-medium text-balance lg:px-8 lg:text-display ${css.sign}`}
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
          <div className="absolute top-6 right-3 z-10 rounded-full border-2 border-ink bg-surface lg:right-6">
            <SoundButton inline />
          </div>
        </section>

        <div aria-hidden className="relative z-10 flex h-6 justify-around border-y-4 border-ink bg-(--wood)">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="-mt-3 size-6 rounded-t-full border-4 border-ink bg-surface" />
          ))}
        </div>
      </div>

      <section className="px-6 pt-8 lg:pt-6">
        <form
          action={alone ? soloAction : hostAction}
          onSubmit={() => {
            play("drum");
            stage.current?.scrollIntoView({
              block: "nearest",
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            });
          }}
          className="mx-auto grid max-w-[960px] gap-6 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16"
        >
          <input type="hidden" name="game" value={game} />
          <input type="hidden" name="way" value={game === "scribble" ? way : game} />
          <div aria-live="polite" className="min-w-0">
            <h2 className="font-serif text-title font-medium">{t.games[game].name}</h2>
            <p className="mt-2 max-w-[46ch] text-muted">
              {alone
                ? t.solo[game === "scribble" ? way : game]
                : t.games[game].about}
            </p>
          </div>
          {game === "book" && <BookPicker shelf={shelf} />}
          <div className="grid gap-4 lg:w-96">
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
              className={`min-h-16 cursor-pointer rounded-control bg-accent px-6 py-2 font-serif text-title font-medium text-balance text-on-accent disabled:cursor-default ${css.big}`}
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

        <div
          role="group"
          aria-label={t.arena.pickGame}
          className="mx-auto mt-12 grid max-w-[1000px] grid-cols-2 gap-4 lg:grid-cols-5 lg:gap-6"
        >
          {games.map((option) => {
            const Icon = covers[option];
            return (
              <button
                key={option}
                type="button"
                aria-pressed={game === option}
                onClick={() => setGame(option)}
                className={`relative grid min-h-32 cursor-pointer last:odd:col-span-2 lg:last:odd:col-span-1 place-items-center content-center gap-2 rounded-r-control rounded-l-[4px] px-2 py-6 lg:px-4 text-center lg:aspect-[300/380] lg:gap-6 bg-surface text-ink aria-pressed:bg-accent aria-pressed:text-on-accent ${css.cover}`}
              >
                <span aria-hidden className="absolute inset-2 rounded-[4px] border border-current opacity-30" />
                <Icon aria-hidden strokeWidth={1.5} className="size-8 lg:size-16" />
                <span className="max-w-full font-serif text-sm font-medium text-balance sm:text-base lg:text-section">
                  {t.games[option].name}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
