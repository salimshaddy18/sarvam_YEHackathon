"use client";

import { ArrowLeft, Coffee, MoonStar, Sun, TrainFront } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Cover } from "@/components/library/Cover";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import type { Book } from "@/lib/books";
import { genres, type Genre } from "@/lib/books/shared";
import {
  emblems,
  frames,
  inks,
  lineLength,
  moments,
  mostGenres,
  nameLength,
  paces,
  pickBooks,
  quirkPairs,
  titleOf,
  type Card,
  type RewardEmblem,
} from "@/lib/card";
import { formatUnit } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { saveCard } from "./actions";
import css from "./cloth.module.css";
import { EmblemArt, FrameArt } from "./CoverArt";
import { FirstLines } from "./FirstLines";
import { ReaderBook } from "./ReaderBook";

const steps = [
  "name",
  "genres",
  "line",
  "quirks",
  "time",
  "beloved",
  "cover",
] as const;
const momentIcons = {
  morning: Coffee,
  travel: TrainFront,
  quiet: Sun,
  night: MoonStar,
};

export type MakerBook = Pick<
  Book,
  "slug" | "title" | "author" | "opening" | "cover" | "genres" | "minutes"
>;

const tile =
  "relative cursor-pointer rounded-control border border-line bg-surface transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98] has-checked:border-accent has-checked:text-accent has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

/** One choice out of several, drawn as a tile. */
function Choice({
  name,
  checked,
  onPick,
  className = "",
  children,
}: {
  name: string;
  checked: boolean;
  onPick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`${tile} ${className}`}>
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onPick}
        className="sr-only"
      />
      {children}
    </label>
  );
}

/** Asks one thing at a time, while the answers turn into a book beside it. */
export function CardMaker({
  first,
  rewards,
  fallbackName,
  books,
  next,
}: {
  first: Card;
  /** The streak emblems they have earned. */
  rewards: RewardEmblem[];
  /** Stands on the card until they type a name. */
  fallbackName: string;
  books: MakerBook[];
  /** The screen they came for, before they had to sign up. */
  next?: string;
}) {
  const { language, messages } = useI18n();
  const t = messages.card;
  const router = useRouter();
  const [card, setCard] = useState(first);
  const [at, setAt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const step = steps[at];
  const last = at === steps.length - 1;
  const change = (next: Partial<Card>) =>
    setCard((now) => ({ ...now, ...next }));

  // Read out each new question, but do not take focus when the page opens.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [at]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!last) return setAt(at + 1);
    setFailed(false);
    startSaving(async () => {
      const saved = await saveCard(card).catch(() => false);
      if (saved) router.push(next ?? "/profile");
      else setFailed(true);
    });
  }

  function toggle(genre: Genre) {
    change({
      genres: card.genres.includes(genre)
        ? card.genres.filter((chosen) => chosen !== genre)
        : [...card.genres, genre].slice(0, mostGenres),
    });
  }

  const name = card.name.trim() || fallbackName;
  const title = titleOf(card, t);
  const example =
    books.find((book) => book.slug === card.openingBook) ??
    pickBooks(books, card.genres)[0] ??
    books[0];

  const questions: Record<(typeof steps)[number], ReactNode> = {
    name: (
      <TextField
        name="card-name"
        label={t.nameLabel}
        autoComplete="nickname"
        maxLength={nameLength}
        placeholder={fallbackName}
        value={card.name}
        onChange={(event) => change({ name: event.target.value })}
      />
    ),
    genres: (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {genres.map((genre) => {
          const place = card.genres.indexOf(genre) + 1;
          const book = books.find((known) => known.genres[0] === genre);
          return (
            <label
              key={genre}
              className={`${tile} flex flex-col items-center gap-3 px-2 py-4 text-center text-sm font-medium`}
            >
              <input
                type="checkbox"
                checked={place > 0}
                disabled={place === 0 && card.genres.length === mostGenres}
                onChange={() => toggle(genre)}
                className="sr-only"
              />
              {place > 0 && (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-accent text-sm text-on-accent"
                >
                  {place}
                </span>
              )}
              {book && (
                <span aria-hidden className="block w-10">
                  <Cover book={book} />
                </span>
              )}
              {messages.genres[genre]}
            </label>
          );
        })}
      </div>
    ),
    line: (
      <FirstLines
        books={books}
        favourites={card.genres}
        chosen={card.openingBook}
        onPick={(openingBook) => change({ openingBook })}
      />
    ),
    quirks: (
      <div className="grid gap-4">
        {quirkPairs.map((pair) => (
          <div
            key={pair[0]}
            role="radiogroup"
            aria-label={pair.map((quirk) => t.quirks[quirk]).join(" / ")}
            className="grid grid-cols-2 gap-2"
          >
            {pair.map((quirk) => (
              <Choice
                key={quirk}
                name={pair[0]}
                checked={card.quirks.includes(quirk)}
                onPick={() =>
                  change({
                    quirks: [
                      ...card.quirks.filter(
                        (other) => !pair.some((known) => known === other),
                      ),
                      quirk,
                    ],
                  })
                }
                className="grid min-h-20 place-items-center px-2 py-3 text-center font-serif text-[15px] font-medium text-balance sm:text-[18px]"
              >
                {t.quirks[quirk]}
              </Choice>
            ))}
          </div>
        ))}
      </div>
    ),
    time: (
      <div className="grid gap-6">
        <fieldset>
          <legend className="text-sm font-medium">{t.when}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {moments.map((moment) => {
              const Icon = momentIcons[moment];
              return (
                <Choice
                  key={moment}
                  name="moment"
                  checked={card.moment === moment}
                  onPick={() => change({ moment })}
                  className="flex flex-col items-center gap-2 px-2 py-4 text-center text-sm font-medium text-balance"
                >
                  <Icon aria-hidden size={24} strokeWidth={1.5} />
                  {t.moments[moment]}
                </Choice>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">{t.howLong}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {paces.map((minutes) => (
              <Choice
                key={minutes}
                name="minutes"
                checked={card.minutes === minutes}
                onPick={() => change({ minutes })}
                className="grid min-h-12 place-items-center px-2 py-2 text-center font-medium"
              >
                {formatUnit(minutes, "minute", language)}
              </Choice>
            ))}
          </div>
        </fieldset>
        <p role="status" className="min-h-12 text-muted">
          {card.minutes &&
            example &&
            fill(t.pace, {
              title: example.title,
              days: formatUnit(
                Math.ceil(example.minutes / card.minutes),
                "day",
                language,
              ),
            })}
        </p>
      </div>
    ),
    beloved: (
      <TextField
        name="beloved"
        label={t.belovedLabel}
        hint={t.belovedHint}
        autoComplete="off"
        maxLength={lineLength}
        value={card.belovedBook}
        onChange={(event) => change({ belovedBook: event.target.value })}
      />
    ),
    cover: (
      <div className="grid gap-6">
        {/* Wide screens show it beside the form instead. */}
        <div aria-hidden className="mx-auto w-52 lg:hidden">
          <ReaderBook card={card} title={title} name={name} />
        </div>
        <fieldset>
          <legend className="text-sm font-medium">{t.emblem}</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[...emblems, ...rewards].map((emblem) => (
              <Choice
                key={emblem}
                name="emblem"
                checked={card.emblem === emblem}
                onPick={() => change({ emblem })}
                className="grid place-items-center p-2"
              >
                <EmblemArt emblem={emblem} className="w-12" />
                <span className="sr-only">{t.emblems[emblem]}</span>
              </Choice>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">
            {t.ink}
            <span aria-hidden className="ml-2 font-normal text-muted">
              {t.inks[card.ink]}
            </span>
          </legend>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {inks.map((ink) => (
              <Choice
                key={ink}
                name="ink"
                checked={card.ink === ink}
                onPick={() => change({ ink })}
                className="grid place-items-center py-3 has-checked:ring-1 has-checked:ring-accent"
              >
                <span
                  aria-hidden
                  data-ink={ink}
                  className={`h-12 w-10 rounded-[4px] ${css.book} ${css.cover} ${css.small}`}
                />
                <span className="sr-only">{t.inks[ink]}</span>
              </Choice>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">{t.frame}</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {frames.map((frame) => (
              <Choice
                key={frame}
                name="frame"
                checked={card.frame === frame}
                onPick={() => change({ frame })}
                className="grid min-h-16 place-items-center p-1"
              >
                <FrameArt frame={frame} className="w-9 [stroke-width:6]" />
                <span className="sr-only">{t.frames[frame]}</span>
              </Choice>
            ))}
          </div>
        </fieldset>
        <TextField
          name="motto"
          label={t.motto}
          autoComplete="off"
          maxLength={lineLength}
          value={card.motto}
          onChange={(event) => change({ motto: event.target.value })}
        />
      </div>
    ),
  };
  const hints: Partial<Record<(typeof steps)[number], string>> = {
    genres: t.genresHint,
    line: t.lineHint,
    cover: t.coverHint,
  };
  const secret = step === "time";

  return (
    <main className="mx-auto max-w-[1120px] px-6 py-6 lg:py-8">
      <div className="flex min-h-11 items-center justify-between gap-4 text-sm font-medium">
        <p className="font-serif text-section text-accent">BookedIn</p>
        <Link
          href={next ?? (first.made ? "/profile" : "/library")}
          className="inline-flex min-h-11 items-center rounded-control border border-line bg-surface px-4 text-right text-accent hover:border-muted"
        >
          {first.made ? t.cancel : t.later}
        </Link>
      </div>

      <div className="mt-6 grid gap-12 lg:mt-12 lg:grid-cols-2 lg:items-start">
        <form onSubmit={onSubmit}>
          <div className="flex items-center gap-2">
            {steps.map((name, index) => (
              <span
                key={name}
                aria-hidden
                className={`h-1 flex-1 rounded-full transition-colors duration-(--base) ${index <= at ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
          <div key={step} className="rise mt-6">
            <p className="text-sm text-muted">
              {fill(t.step, { step: at + 1, steps: steps.length })}
            </p>
            <h1
              ref={heading}
              tabIndex={-1}
              className="mt-2 font-serif text-title font-medium text-balance outline-none"
            >
              {t.questions[step]}
            </h1>
            {hints[step] && <p className="mt-2 text-muted">{hints[step]}</p>}
            <div role="group" aria-label={t.questions[step]} className="mt-6">
              {questions[step]}
            </div>
          </div>

          <div className="mt-8 flex gap-2">
            {at > 0 && (
              <Button
                type="button"
                variant="quiet"
                aria-label={t.back}
                onClick={() => setAt(at - 1)}
                className="!px-4"
              >
                <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
              </Button>
            )}
            <Button disabled={saving} className="flex-1">
              {last ? t.finish : t.next}
            </Button>
          </div>
          <p className="mt-4 text-center text-sm text-muted">
            {secret ? t.onlyYou : t.everyone}
          </p>
          {failed && (
            <p role="alert" className="mt-2 text-center text-sm text-danger">
              {t.failed}
            </p>
          )}
        </form>

        <div
          aria-hidden
          className="sticky top-12 mx-auto hidden w-[340px] lg:block"
        >
          <ReaderBook card={card} title={title} name={name} />
        </div>
      </div>
    </main>
  );
}
