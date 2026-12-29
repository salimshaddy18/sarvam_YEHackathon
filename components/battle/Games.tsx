"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { chooseGame, type RoomForm } from "@/app/(app)/battle/actions";
import { Cover } from "@/components/library/Cover";
import { Button } from "@/components/ui/Button";
import type { Book } from "@/lib/books";
import { faces, games, isQuizBook, type Game, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import css from "./arena.module.css";
import daylight from "./daylight.module.css";
import { EmoteArt } from "./Emote";
import { Backdrop, Scene, SideCurtain, Valance } from "./scenes";
import { SoundButton } from "./SoundButton";

const chooseGameSteadily = steady(chooseGame, () => ({ error: "failed" }));

type Shelf = Pick<Book, "slug" | "cover" | "title" | "author">[];

/** Every game as a book cover. */
function GameShelf({
  game,
  onPick,
  disabled,
}: {
  game: Game;
  onPick: (game: Game) => void;
  disabled: boolean;
}) {
  const t = useI18n().messages.battle;
  return (
    <div role="group" aria-label={t.arena.pickGame} className="flex flex-wrap justify-center gap-3 sm:grid sm:grid-cols-5 lg:gap-4">
      {games.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={game === option}
          disabled={disabled}
          onClick={() => onPick(option)}
          className={`grid min-w-0 max-sm:w-[calc((100%-24px)/3)] cursor-pointer content-start rounded-r-control rounded-l-[4px] bg-surface p-1 text-center text-ink aria-pressed:bg-accent aria-pressed:text-on-accent lg:p-2 ${css.cover}`}
        >
          <span
            aria-hidden
            className={`grid aspect-[4/3] place-items-center overflow-hidden sm:aspect-square rounded-[4px] bg-(--tint) ${daylight.day} ${css.set}`}
          >
            <EmoteArt key={`${game === option}`} kind={faces[option]} live={game === option} className="size-5/6" />
          </span>
          <span className="grid min-h-12 min-w-0 place-items-center pt-1 font-serif text-sm font-medium text-balance break-words">
            {t.games[option].name}
          </span>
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
    <fieldset className="min-w-0">
      <legend className="font-medium">{t.reading.pick}</legend>
      <div className="-mx-6 flex items-end gap-4 overflow-x-auto px-6 pt-3 pb-3 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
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

// Always the same object. On the server a new {} each time looks like a change, over and over.
const nothing: RoomForm = {};

/** The game this room plays next, and how the host changes it. */
export function useChoice(room: Room, refresh: () => void) {
  const [state, action, pending] = useActionState(chooseGameSteadily, nothing);
  const [, begin] = useTransition();
  // What they tapped shows at once, before the room itself has changed.
  const [wanted, setWanted] = useState<Game | null>(null);
  // Book with Friends needs a book first.
  const [picking, setPicking] = useState(false);
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.error) setWanted(null);
  }
  const waiting = room.status === "waiting";
  if (wanted && !picking && !pending && waiting && wanted === room.game) setWanted(null);
  useEffect(() => {
    refresh();
  }, [state, refresh]);

  const send = (game: Game, book?: string) => {
    const form = new FormData();
    form.set("code", room.code);
    form.set("game", game);
    if (book) form.set("book", book);
    setPicking(false);
    setWanted(game);
    begin(() => action(form));
  };
  const game = wanted ?? room.game;
  return {
    game,
    picking,
    pending,
    error: state.error,
    /** The room has the game they see, so it can start. */
    settled: !picking && !pending && game === room.game,
    send,
    choose: (next: Game) => {
      if (next === "book") {
        setPicking(true);
        setWanted(next);
      } else if (next === room.game && waiting) {
        setPicking(false);
        setWanted(null);
      } else send(next);
    },
  };
}

/**
 * The chosen game on a small stage, and every game below it. The host picks,
 * and the others see it change.
 */
export function Lobby({
  room,
  library,
  choice,
  alone,
}: {
  room: Room;
  library: Shelf;
  choice: ReturnType<typeof useChoice>;
  /** Playing without friends. */
  alone: boolean;
}) {
  const t = useI18n().messages.battle;
  const { game, picking, pending, error, choose, send } = choice;
  const waiting = room.status === "waiting";
  const host = room.players.some((player) => player.me && player.host);

  return (
    <section className="mt-8 first:mt-0">
      {waiting && (
        <>
          <div className={`rounded-sheet border-4 border-ink text-ink ${daylight.day} ${css.set} ${css.stage} ${css.lobby}`}>
            <Backdrop />
            <SideCurtain className={css.side} />
            <SideCurtain className={`${css.side} ${css.right}`} />
            <Valance className={css.valance} />
            <h1
              key={game}
              className={`rounded-control bg-surface px-4 pt-1 pb-2 text-center font-serif text-section font-medium text-balance lg:px-6 lg:text-title ${css.sign}`}
            >
              {t.games[game].name}
            </h1>
            <div className={css.show}>
              <Scene key={game} game={game} words={t.arena} />
            </div>
            <div className="absolute right-2 bottom-2 z-10 rounded-full border-2 border-ink bg-surface">
              <SoundButton inline />
            </div>
          </div>
          <p aria-live="polite" className="mx-auto mt-4 max-w-[52ch] text-center text-balance text-muted">
            {alone && game !== "scribble" ? t.solo[game] : t.games[game].about}
          </p>
        </>
      )}
      {host && (
        <div className={waiting ? "mt-4 lg:mt-6" : ""}>
          <h2 className="mb-3 text-center text-sm font-medium">{t.arena.pickGame}</h2>
          <GameShelf game={game} onPick={choose} disabled={pending} />
        </div>
      )}
      {picking && (
        <form
          action={(form) => send("book", String(form.get("book")))}
          className="mt-6 grid gap-4"
        >
          <BookPicker shelf={library.filter(({ slug }) => isQuizBook(slug))} />
          <Button disabled={pending}>{t.reading.choose}</Button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-2 text-center text-sm text-danger">
          {t.errors[error]}
        </p>
      )}
    </section>
  );
}
