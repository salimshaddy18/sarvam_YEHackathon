"use client";

import { ArrowUp, AudioLines, Square, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ask } from "@/components/reading/sarvam-client";
import { moodOf } from "@/components/reading/voices";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Sheet } from "@/components/ui/Sheet";
import type { Book } from "@/lib/books";
import type { Said } from "@/lib/books/talk";
import { useI18n } from "@/lib/i18n/client";
import {
  fill,
  isLanguage,
  languageOptions,
  type Language,
} from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { BookBuddy } from "./BookBuddy";
import { LiveTalk } from "./LiveTalk";
import { speak, useVoice } from "./useVoice";

type Person = { name: string; who: string; sound: string };
type Cast = {
  /** The title in the language of the talk. */
  title: string;
  words: Messages["talk"]["words"];
  /** Null when they could not be found. Then only the book talks. */
  people: Person[] | null;
};

export type TalkingBook = Pick<Book, "slug" | "title" | "author" | "cover" | "genres">;

const longest = 500;

/** Greetings are kept while the app is open, so each is asked for only once. */
const greetings = new Map<string, Promise<string | null>>();

function greetingOf(slug: string, who: number | null, language: Language) {
  const id = `${slug} ${who} ${language}`;
  let greeting = greetings.get(id);
  if (!greeting) {
    greeting = Promise.race([
      ask<{ reply: string }>(`/api/books/${slug}/talk`, {
        who,
        language,
        said: [],
      }).then(({ reply }) => reply),
      // Nobody should wait long for a hello.
      new Promise<never>((_, reject) => setTimeout(reject, 6000)),
    ]).catch(() => {
      greetings.delete(id);
      return null;
    });
    greetings.set(id, greeting);
  }
  return greeting;
}

/** The living book beside the real one. A tap opens a talk with it. */
export function TalkToBook({
  book,
  talking = false,
}: {
  book: TalkingBook;
  /** They came here to talk, so begin at once. */
  talking?: boolean;
}) {
  const { messages } = useI18n();
  const t = messages.talk;
  const [open, setOpen] = useState(talking);
  // Stays once opened, so closing the panel does not end the talk.
  const [met, setMet] = useState(talking);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMet(true);
          setOpen(true);
        }}
        className="group flex w-full max-w-[480px] cursor-pointer items-center gap-2 text-left"
      >
        <span className="w-28 shrink-0">
          <BookBuddy book={book} />
        </span>
        <span className="relative min-w-0 flex-1 rounded-sheet border border-line bg-surface px-4 py-3 group-hover:border-muted">
          <span
            aria-hidden
            className="absolute top-1/2 -left-[7px] size-3 -translate-y-1/2 rotate-45 border-b border-l border-line bg-surface group-hover:border-muted"
          />
          <span className="block font-serif text-section font-medium">
            {t.invite}
          </span>
          <span className="mt-1 block text-sm text-muted">{t.inviteHint}</span>
        </span>
      </button>
      {met && (
        <TalkSheet book={book} open={open} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

/** The panel with the talk. Keep it on the page, and the talk goes on later. */
export function TalkSheet({
  book,
  open,
  onClose,
}: {
  book: TalkingBook;
  open: boolean;
  onClose: () => void;
}) {
  const { messages } = useI18n();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={messages.talk.title}
      closeLabel={messages.reader.closeSheet}
    >
      <Talk book={book} open={open} />
    </Sheet>
  );
}

function Talk({ book, open }: { book: TalkingBook; open: boolean }) {
  const { language: appLanguage, messages } = useI18n();
  const t = messages.talk;
  const [language, setLanguage] = useState<Language>(appLanguage);
  const [casts, setCasts] = useState<Partial<Record<Language, Cast>>>({});
  const [castFailed, setCastFailed] = useState(false);
  /** The number of a character, or null for the book itself. */
  const [who, setWho] = useState<number | null>(null);
  /** One talk with each of them. The key is their number, or "null". */
  const [talks, setTalks] = useState<Record<string, Said[]>>({});
  /** How each of them says hello. Null when they could not. */
  const [hellos, setHellos] = useState<Record<string, string | null>>({});
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<
    keyof Messages["talk"]["problems"] | null
  >(null);
  /** Talking aloud, hands free, instead of typing. */
  const [live, setLive] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const last = useRef<HTMLLIElement>(null);
  const voice = useVoice();

  const cast = casts[language];
  const people = cast?.people ?? [];
  const person = who === null ? null : people[who];
  // The words of the talk are in its own language, once we have them.
  const words = cast?.words ?? t.words;
  const said = talks[String(who)] ?? [];
  const name = person?.name ?? t.theBook;

  const meet = useCallback(
    (wanted: Language) => {
      setCastFailed(false);
      return ask<Cast>(`/api/books/${book.slug}/characters`, {
        language: wanted,
      })
        .then((found) => {
          setCasts((now) => ({ ...now, [wanted]: found }));
          setCastFailed(!found.people);
        })
        .catch(() => setCastFailed(true));
    },
    [book.slug],
  );

  useEffect(() => {
    // Only the first time a language is chosen.
    ask<Cast>(`/api/books/${book.slug}/characters`, { language: appLanguage })
      .then((found) => {
        setCasts((now) => ({ ...now, [appLanguage]: found }));
        setCastFailed(!found.people);
      })
      .catch(() => setCastFailed(true));
  }, [book.slug, appLanguage]);

  useEffect(() => {
    greetingOf(book.slug, who, language).then((greeting) =>
      setHellos((now) => ({ ...now, [`${who} ${language}`]: greeting })),
    );
  }, [book.slug, who, language]);

  useEffect(() => {
    last.current?.scrollIntoView({ block: "nearest" });
  }, [said.length, waiting]);

  // Nothing keeps talking or listening behind a closed panel.
  const { stop } = voice;
  const quiet = useRef(stop);
  useEffect(() => {
    quiet.current = stop;
  });
  useEffect(() => {
    if (!open) quiet.current();
  }, [open]);

  function choose(next: Language) {
    voice.stop();
    setProblem(null);
    setLanguage(next);
    if (!casts[next]?.people) meet(next);
  }

  /** Adds their line to the talk, and returns the answer. */
  async function send(text: string): Promise<string | null> {
    const line = text.trim().slice(0, longest);
    if (!line || waiting) return null;
    voice.stop();
    const place = String(who);
    const next = [...said, { mine: true, text: line }];
    setTalks((now) => ({ ...now, [place]: next }));
    setDraft("");
    setProblem(null);
    setWaiting(true);
    try {
      const { reply } = await ask<{ reply: string }>(
        `/api/books/${book.slug}/talk`,
        {
          who,
          language,
          said: greeting ? [{ mine: false, text: greeting }, ...next] : next,
        },
      );
      setTalks((now) => ({
        ...now,
        [place]: [...next, { mine: false, text: reply }],
      }));
      setWaiting(false);
      return reply;
    } catch (error) {
      // Give their words back, so nothing is lost.
      setTalks((now) => ({ ...now, [place]: said }));
      setDraft(line);
      setProblem(
        error instanceof Error && error.message === "enough"
          ? "enough"
          : "failed",
      );
      // The chat shows what went wrong, with their words ready to send again.
      setLive(false);
    }
    setWaiting(false);
    return null;
  }

  const sound = person?.sound ?? moodOf(book);
  const title = cast?.title ?? book.title;
  const greeting = hellos[`${who} ${language}`];
  // Without a greeting of their own, they say a plain one.
  const hello =
    greeting ??
    (person
      ? fill(words.helloCharacter, { name: person.name })
      : fill(words.helloBook, { title }));

  // Closing the panel ends it.
  if (live && open)
    return (
      <LiveTalk
        book={book}
        name={person?.name ?? title}
        sound={sound}
        language={language}
        hello={hello}
        said={said}
        onSay={send}
        onEnd={(why) => {
          setLive(false);
          if (why) setProblem(why);
        }}
      />
    );

  const starters = person ? words.askCharacter : words.askBook;
  return (
    <>
      <div className="flex items-center gap-4">
        <div className="w-24 shrink-0">
          <BookBuddy
            book={book}
            mood={
              waiting
                ? "thinking"
                : voice.state === "playing"
                  ? "talking"
                  : "idle"
            }
          />
        </div>
        <div className="min-w-0">
          <p
            lang={language}
            className="font-serif text-book font-medium break-words"
          >
            {name}
          </p>
          <p lang={language} className="text-sm break-words text-muted">
            {person?.who ?? title}
          </p>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <span aria-hidden className="text-muted">
              {t.language}
            </span>
            <Select
              label={t.language}
              value={language}
              options={languageOptions}
              disabled={waiting}
              onChange={(next) => {
                if (isLanguage(next)) choose(next);
              }}
              className="font-medium"
            />
          </div>
        </div>
      </div>

      <div
        role="group"
        aria-label={t.who}
        className="-mx-6 mt-4 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]"
      >
        {[null, ...people.keys()].map((index) => (
          <button
            key={String(index)}
            type="button"
            aria-pressed={who === index}
            disabled={waiting}
            onClick={() => {
              voice.stop();
              setProblem(null);
              setWho(index);
            }}
            className="min-h-11 shrink-0 cursor-pointer rounded-control border border-line px-4 text-sm font-medium text-muted aria-pressed:border-accent aria-pressed:text-accent"
          >
            {index === null ? (
              t.theBook
            ) : (
              <span lang={language}>{people[index].name}</span>
            )}
          </button>
        ))}
      </div>
      <p role="status" className="mt-2 text-sm text-muted">
        {!cast && !castFailed
          ? t.finding
          : cast?.people?.length === 0 && t.onlyBook}
      </p>
      {castFailed && (
        <p className="text-sm">
          {t.notFound}{" "}
          <button
            type="button"
            onClick={() => meet(language)}
            className="min-h-11 cursor-pointer font-medium text-accent"
          >
            {t.lookAgain}
          </button>
        </p>
      )}

      <Button
        type="button"
        // It greets them in the language of the talk, so that has to be here.
        disabled={waiting || greeting === undefined || (!cast && !castFailed)}
        onClick={() => {
          voice.stop();
          setProblem(null);
          setLive(true);
        }}
        className="mt-2 w-full gap-2"
      >
        <AudioLines aria-hidden size={20} strokeWidth={1.5} />
        {t.live.start}
      </Button>
      <p className="mt-2 text-center text-sm text-muted">{t.live.hint}</p>

      <ul
        role="log"
        aria-label={t.title}
        lang={language}
        className="mt-4 grid gap-3"
      >
        <li className="mr-8 rounded-control bg-paper px-4 py-3 font-serif break-words">
          {greeting === undefined ? (
            <span lang={appLanguage} className="text-muted">
              {t.thinking}
            </span>
          ) : (
            hello
          )}
        </li>
        {said.map(({ mine, text }, index) =>
          mine ? (
            <li
              key={index}
              ref={index === said.length - 1 ? last : undefined}
              className="ml-8 scroll-mb-48 justify-self-end rounded-control border border-accent px-4 py-3 break-words"
            >
              {text}
            </li>
          ) : (
            <li
              key={index}
              ref={index === said.length - 1 ? last : undefined}
              className="rise mr-8 scroll-mb-48 rounded-control bg-paper px-4 pt-3 font-serif break-words whitespace-pre-line"
            >
              {text}
              <button
                type="button"
                onClick={() => {
                  const start = () => {
                    setPlaying(index);
                    voice.toggle(
                      `${language} ${sound} ${text}`,
                      speak(text, language, sound),
                    );
                  };
                  if (voice.state !== "idle") voice.stop();
                  if (voice.state === "idle" || playing !== index) start();
                }}
                className="flex min-h-11 cursor-pointer items-center gap-2 font-sans text-sm font-medium text-accent"
              >
                {voice.state !== "idle" && playing === index ? (
                  <Square aria-hidden size={16} strokeWidth={1.5} />
                ) : (
                  <Volume2 aria-hidden size={16} strokeWidth={1.5} />
                )}
                {voice.state === "idle" || playing !== index
                  ? messages.author.hear
                  : voice.state === "loading"
                    ? messages.marks.preparingVoice
                    : messages.marks.stopListening}
              </button>
            </li>
          ),
        )}
        {waiting && (
          <li ref={last} className="mr-8 scroll-mb-48 px-4 text-sm text-muted">
            {t.thinking}
          </li>
        )}
      </ul>
      {said.length === 0 && (
        <ul lang={language} className="mt-4 grid justify-items-start gap-2">
          {starters.map((question) => (
            <li key={question}>
              <button
                type="button"
                onClick={() => send(question)}
                className="min-h-11 cursor-pointer rounded-control border border-line px-4 py-2 text-left text-sm font-medium text-accent hover:border-muted"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
        className="sticky -bottom-6 -mx-6 mt-4 -mb-6 border-t border-line bg-surface px-6 pt-3 pb-4"
      >
        <p role="alert" className="text-sm text-danger not-empty:mb-2">
          {problem
            ? t.problems[problem]
            : voice.failed && messages.author.hearFailed}
        </p>
        <div className="flex items-end gap-2">
          <input
            aria-label={t.write}
            placeholder={t.write}
            value={draft}
            maxLength={longest}
            autoComplete="off"
            onChange={(event) => setDraft(event.target.value)}
            className="h-12 min-w-0 flex-1 rounded-control border border-muted bg-surface px-4 text-ellipsis"
          />
          <button
            aria-label={t.send}
            disabled={waiting || !draft.trim()}
            className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-control border border-accent text-accent disabled:opacity-60"
          >
            <ArrowUp aria-hidden size={20} strokeWidth={1.5} />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">{t.byAi}</p>
      </form>
    </>
  );
}
