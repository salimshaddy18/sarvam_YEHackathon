"use client";

import { ExternalLink, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookReviews } from "@/components/author/BookReviews";
import { ask } from "@/components/reading/sarvam-client";
import { sarvamLanguages } from "@/components/reading/speech";
import { buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import {
  leastLetters,
  mostLetters,
  type OtherBook,
} from "@/lib/books/elsewhere";
import type { Review } from "@/lib/books/feedback";
import { searchable } from "@/lib/books/shared";
import { languageName, localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Cover } from "./Cover";

const wordsOf = (text: string) =>
  searchable(text)
    .replace(/['’]s\b/g, "")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

type Own = { title: string; author: string; originalTitle: string };

/** "Alice in Wonderland" is our "Alice's Adventures in Wonderland". */
function isSame(book: OtherBook, own: Own) {
  const title = wordsOf(book.title);
  const author = wordsOf(book.author);
  return [own.title, own.originalTitle].some((name) => {
    const words = wordsOf(name);
    return (
      words.join(" ") === title.join(" ") ||
      // The author's last name, then every word of the shorter title.
      (wordsOf(own.author).at(-1) === author.at(-1) &&
        title.length > 1 &&
        title.every((word) => words.includes(word)))
    );
  });
}

/** Long enough to finish a word before we ask. */
const pause = 600;

// Kept while the app is open, so typing back and forth asks only once.
const asked = new Map<string, Promise<OtherBook[]>>();

function find(words: string) {
  let answer = asked.get(words);
  if (!answer) {
    answer = fetch(`/api/elsewhere?q=${encodeURIComponent(words)}`).then(
      async (response) => {
        if (!response.ok) throw new Error("elsewhere");
        return (await response.json()).books;
      },
    );
    asked.set(words, answer);
    answer.catch(() => asked.delete(words));
  }
  return answer;
}

/** Open Library's pictures come in every size, so all get the same place. */
const asBook = (book: OtherBook) => ({
  slug: book.work,
  title: book.title,
  author: book.author,
  cover: { src: book.cover, width: 2, height: 3 },
});

const link =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-accent";

/** What readers here think of it, and a place for their own review. */
function Reviews({ work }: { work: string }) {
  const { messages } = useI18n();
  const [found, setFound] = useState<
    | { username: string; userId: string | null; others: Review[] | null }
    | "failed"
  >();

  useEffect(() => {
    let gone = false;
    fetch(`/api/elsewhere/${work}/reviews`)
      .then((response) => {
        if (!response.ok) throw new Error("reviews");
        return response.json();
      })
      .then(
        (answer) => {
          if (!gone) setFound(answer);
        },
        () => {
          if (!gone) setFound("failed");
        },
      );
    return () => {
      gone = true;
    };
  }, [work]);

  if (!found)
    return <span aria-hidden className="block h-24 rounded-cover bg-line" />;
  if (found === "failed")
    return (
      <p role="alert" className="text-danger">
        {messages.author.failed}
      </p>
    );
  return <BookReviews slug={work} mine={false} {...found} />;
}

/** Everything we can tell about a book that we do not have. */
function Details({ book }: { book: OtherBook }) {
  const { language, messages } = useI18n();
  const t = messages.elsewhere;
  const [about, setAbout] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [translation, setTranslation] = useState<
    { state: "none" | "loading" | "failed" } | { state: "done"; text: string }
  >({ state: "none" });
  const number = new Intl.NumberFormat(localeOf(language), {
    maximumFractionDigits: 1,
  });

  useEffect(() => {
    let gone = false;
    fetch(`/api/elsewhere/${book.work}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("elsewhere");
        const answer = await response.json();
        if (!gone) setAbout(answer.about);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
    };
  }, [book.work]);

  const translate = async () => {
    setTranslation({ state: "loading" });
    try {
      const { translation: text } = await ask<{ translation: string }>(
        "/read/translate",
        { text: about, language: sarvamLanguages[language] },
      );
      setTranslation({ state: "done", text });
    } catch {
      setTranslation({ state: "failed" });
    }
  };

  const facts = [
    book.year && [messages.book.published, String(book.year)],
    book.pages && [messages.book.pages, number.format(book.pages)],
    book.languages.length > 0 && [
      t.languages,
      book.languages.map((code) => languageName(code, language)).join(", "),
    ],
  ].filter((fact): fact is [string, string] => Array.isArray(fact));

  return (
    <>
      <div className="flex gap-4">
        <div className="w-32 shrink-0">
          <Cover book={asBook(book)} />
        </div>
        <div className="min-w-0">
          <p className="font-serif text-section font-medium break-words">
            {book.title}
          </p>
          <p className="mt-1 text-muted">{book.author}</p>
          {book.rating && (
            <p className="mt-2 flex items-center gap-2 text-sm font-medium">
              <Star
                aria-hidden
                size={20}
                strokeWidth={1.5}
                className="shrink-0 fill-highlight text-accent"
              />
              {fill(t.rating, { rating: number.format(book.rating) })}
            </p>
          )}
        </div>
      </div>

      {facts.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-6">
          {facts.map(([name, value]) => (
            <div key={name} className="min-w-0 last:odd:col-span-2">
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="mt-6 border-t border-line pt-6">
        <h3 className="font-serif text-book font-medium">{t.about}</h3>
        {about === null && !failed ? (
          <div role="status" aria-label={t.looking} className="mt-3 grid gap-2">
            <span className="h-4 rounded-cover bg-line" />
            <span className="h-4 rounded-cover bg-line" />
            <span className="h-4 w-2/3 rounded-cover bg-line" />
          </div>
        ) : (
          <>
            <p
              lang={translation.state === "done" ? language : undefined}
              className="mt-2 text-pretty break-words whitespace-pre-line"
            >
              {translation.state === "done"
                ? translation.text
                : about || (failed ? t.failed : t.noAbout)}
            </p>
            {about && language !== "en" && translation.state !== "done" && (
              <button
                type="button"
                disabled={translation.state === "loading"}
                onClick={translate}
                className={link}
              >
                {translation.state === "loading"
                  ? messages.marks.translating
                  : messages.marks.translate}
              </button>
            )}
            {translation.state === "failed" && (
              <p role="alert" className="text-sm text-danger">
                {messages.marks.translationFailed}
              </p>
            )}
          </>
        )}
      </section>

      <div className="mt-6 border-t border-line pt-6">
        <Reviews work={book.work} />
      </div>

      <section className="mt-6 border-t border-line pt-6">
        <h3 className="font-serif text-book font-medium">
          {messages.ending.link}
        </h3>
        <p className="mt-2 text-pretty text-muted">{t.ownEnding}</p>
        <Link
          href={`/read/ending/${book.work}`}
          className={`mt-4 w-full ${buttonStyle("quiet")}`}
        >
          {messages.ending.link}
        </Link>
      </section>

      <section className="mt-6 border-t border-line pt-6">
        <p className="text-pretty text-muted">{t.addYours}</p>
        <Link
          href="/library/add"
          className={`mt-4 w-full ${buttonStyle("primary")}`}
        >
          {messages.addBook.title}
        </Link>
        <a
          href={book.free ?? `https://openlibrary.org/works/${book.work}`}
          target="_blank"
          rel="noreferrer"
          className={`mt-2 ${link}`}
        >
          {book.free ? t.readFree : t.source}
          <ExternalLink aria-hidden size={20} strokeWidth={1.5} />
        </a>
      </section>
    </>
  );
}

/** Below our own books: what else there is by that name, with its details. */
export function Elsewhere({
  search,
  ours,
}: {
  search: string;
  /** Our books, so none shows up twice. */
  ours: Own[];
}) {
  const { messages } = useI18n();
  const t = messages.elsewhere;
  const words = search.trim().replace(/\s+/g, " ").toLowerCase();
  const enough = words.length >= leastLetters && words.length <= mostLetters;
  const [result, setResult] = useState<{
    words: string;
    books: OtherBook[] | null;
  }>();
  const [again, setAgain] = useState(0);
  const [open, setOpen] = useState<OtherBook | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!enough) return;
    let gone = false;
    const timer = setTimeout(
      () =>
        find(words).then(
          (books) => {
            if (!gone) setResult({ words, books });
          },
          () => {
            if (!gone) setResult({ words, books: null });
          },
        ),
      asked.has(words) ? 0 : pause,
    );
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [words, enough, again]);

  if (!enough) return null;
  const ready = result?.words === words;
  const books = ready
    ? result.books?.filter((book) => !ours.some((own) => isSame(book, own)))
    : undefined;

  return (
    <section aria-labelledby="elsewhere" className="mt-12">
      <h2 id="elsewhere" className="font-serif text-section font-medium">
        {t.title}
      </h2>
      <p role="status" className="mt-1 text-muted">
        {!ready
          ? t.looking
          : result.books === null
            ? t.failed
            : books?.length === 0
              ? t.none
              : t.hint}
      </p>
      {ready && result.books === null && (
        <button
          type="button"
          onClick={() => {
            setResult(undefined);
            setAgain(again + 1);
          }}
          className={link}
        >
          {t.retry}
        </button>
      )}
      {(!ready || (books && books.length > 0)) && (
        <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
          {!ready
            ? Array.from({ length: 6 }, (_, i) => (
                <li key={i} aria-hidden>
                  <span className="block aspect-2/3 rounded-cover bg-line" />
                  <span className="mt-3 block h-4 rounded-cover bg-line" />
                </li>
              ))
            : books?.map((book) => (
                <li key={book.work} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(book);
                      setShown(true);
                    }}
                    className="group block w-full cursor-pointer text-left transition-transform duration-(--fast) ease-glide active:scale-[0.98]"
                  >
                    <span className="block transition-transform duration-(--base) ease-glide group-hover:-translate-y-1">
                      <Cover book={asBook(book)} />
                    </span>
                    <span className="mt-3 line-clamp-2 font-serif font-medium break-words">
                      {book.title}
                    </span>
                    <span className="mt-1 line-clamp-2 text-sm break-words text-muted">
                      {book.author}
                    </span>
                  </button>
                </li>
              ))}
        </ul>
      )}
      <Sheet
        open={shown}
        onClose={() => setShown(false)}
        title={t.sheet}
        closeLabel={t.close}
      >
        {open && <Details key={open.work} book={open} />}
      </Sheet>
    </section>
  );
}
