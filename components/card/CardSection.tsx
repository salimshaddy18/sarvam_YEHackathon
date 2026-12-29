import { PenLine } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BookLink } from "@/components/library/BookLink";
import { Cover } from "@/components/library/Cover";
import { Section } from "@/components/profile/Section";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Book } from "@/lib/books";
import { getAllBooks } from "@/lib/books/library";
import { firstLine, pickBooks, titleOf } from "@/lib/card";
import { formatPart, formatDate, formatUnit, localeOf } from "@/lib/i18n/format";
import { getCard, getName } from "@/lib/card-store";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";
import { ReaderBook } from "./ReaderBook";

/** A row of books, each with a note under it. */
function Row({
  id,
  title,
  books,
  note,
}: {
  id: string;
  title: string;
  books: Book[];
  note: (book: Book) => ReactNode;
}) {
  if (books.length === 0) return null;
  return (
    <Section id={id} title={title}>
      <ul className="-mx-6 -mt-2 flex gap-8 overflow-x-auto px-6 pt-2 pb-2 [scrollbar-width:none] md:mx-0 md:px-0">
        {books.map((book) => (
          <li key={book.slug} className="shrink-0">
            <BookLink book={book} />
            <div className="mt-2 w-0 min-w-full text-sm">{note(book)}</div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

type Props = {
  user: User;
  /** The last page read in each book, by slug. */
  progress: Record<string, number>;
};

/** The reader as a book, their numbers, and the opening line they chose. */
export async function CardSection({ user, progress }: Props) {
  const [card, name, language, messages] = await Promise.all([
    getCard(user),
    getName(user),
    getLanguage(),
    getMessages(),
  ]);
  const { auth, card: t } = messages;
  const books = await getAllBooks();
  const number = new Intl.NumberFormat(localeOf(language));

  const opened = books.filter((book) => progress[book.slug]);
  const reading = opened.filter((book) => progress[book.slug] < book.pages);
  const facts = [
    [t.stats.reading, reading.length],
    [t.stats.finished, opened.length - reading.length],
    [
      t.stats.pages,
      opened.reduce(
        (sum, book) => sum + Math.min(progress[book.slug], book.pages),
        0,
      ),
    ],
  ] as const;

  const caught = books.find((book) => book.slug === card.openingBook);

  const since =
    user.since &&
    fill(t.since, {
      date: formatDate(new Date(user.since), language, {
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }),
    });
  const about = [
    !user.guest && `@${user.username}`,
    user.role === "author" ? auth.author : auth.reader,
    since,
  ].filter(Boolean);
  const habit = [
    card.moment && t.moments[card.moment],
    card.minutes && formatUnit(card.minutes, "minute", language),
  ].filter(Boolean);
  const notes = [
    [t.bestRead, habit.join(" · ")],
    [t.wornOut, card.belovedBook],
  ].filter(([, value]) => value);

  return (
    <>
      <div className="grid gap-8 md:grid-cols-[300px_1fr] md:items-center md:gap-16">
        <div className="mx-auto w-full max-w-[260px] md:max-w-none">
          <ReaderBook card={card} title={titleOf(card, t)} name={name} />
        </div>

        <div className="min-w-0">
          <h1 className="font-serif text-title font-medium break-words">
            {name}
          </h1>
          <p className="mt-1 text-muted">{about.join(" · ")}</p>
          {card.motto && (
            <p className="mt-4 font-serif text-book break-words italic">
              {card.motto}
            </p>
          )}

          {!card.made && (
            <p className="mt-6 font-serif text-book text-pretty">{t.invite}</p>
          )}
          {card.quirks.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {card.quirks.map((quirk) => (
                <li
                  key={quirk}
                  className="rounded-control bg-surface px-3 py-2 text-sm font-medium"
                >
                  {t.quirks[quirk]}
                </li>
              ))}
            </ul>
          )}
          {notes.length > 0 && (
            <dl className="mt-6 grid gap-4">
              {notes.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="font-serif text-[18px] leading-7 font-medium break-words">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <Link
            href="/welcome"
            prefetch
            className={`mt-8 gap-2 ${buttonStyle(card.made ? "quiet" : "primary")}`}
          >
            <PenLine aria-hidden size={20} strokeWidth={1.5} />
            {card.made ? t.edit : t.make}
          </Link>
        </div>
      </div>

      <div aria-hidden className="h-12" />
      {opened.length > 0 && (
        <dl className="grid grid-cols-3 divide-x divide-line border-t border-line py-6 text-center">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end px-2">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-serif text-title font-medium">
                {number.format(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {caught && (
        <section
          aria-labelledby="caught"
          className="paper page mb-8 rounded-cover border border-line px-6 py-10 text-center sm:px-12"
        >
          <h2 id="caught" className="text-sm font-medium text-muted">
            {t.caught}
          </h2>
          <blockquote
            lang="en"
            className="mx-auto mt-4 max-w-[640px] font-serif text-section text-balance"
          >
            {firstLine(caught.opening)}
          </blockquote>
          <div
            aria-hidden
            className="mx-auto mt-6 w-12 border-t-[3px] border-double border-muted"
          />
          <Link
            href={`/book/${caught.slug}`}
            prefetch
            className="group mx-auto mt-6 inline-flex items-center gap-4 text-left"
          >
            <span aria-hidden className="block w-12 shrink-0">
              <Cover book={caught} />
            </span>
            <span>
              <span className="block font-serif font-medium">
                {caught.title}
              </span>
              <span className="block text-sm text-muted">{caught.author}</span>
              <span className="mt-1 block text-sm font-medium text-accent">
                {t.readThis}
              </span>
            </span>
          </Link>
        </section>
      )}
    </>
  );
}

/** The books they are reading now, and what to read next. */
export async function ReadingRows({ user, progress }: Props) {
  const [card, language, messages, books] = await Promise.all([
    getCard(user),
    getLanguage(),
    getMessages(),
    getAllBooks(),
  ]);
  const { card: t, reading: words } = messages;
  const reading = books.filter(
    (book) => progress[book.slug] && progress[book.slug] < book.pages,
  );
  const unopened = books.filter(
    (book) => !progress[book.slug] && book.slug !== card.openingBook,
  );
  const picks = pickBooks(unopened, card.genres).slice(0, 6);

  return (
    <>
      {reading.length === 0 && (
        <Section id="reading" title={t.reading}>
          <EmptyState kind="lamp" text={words.empty}>
            <Link href="/library" className={buttonStyle("quiet")}>
              {words.emptyAction}
            </Link>
          </EmptyState>
        </Section>
      )}
      <Row
        id="reading"
        title={t.reading}
        books={reading}
        note={(book) => {
          const place = fill(messages.book.done, {
            done: formatPart(progress[book.slug] / book.pages, language),
          });
          return (
            <>
              <p className="mb-2 text-muted">{place}</p>
              <ProgressBar
                value={progress[book.slug] / book.pages}
                label={place}
              />
            </>
          );
        }}
      />

      <Row
        id="picks"
        title={t.picks}
        books={picks}
        note={(book) =>
          card.minutes && (
            <p className="text-accent">
              {fill(t.takes, {
                days: formatUnit(
                  Math.ceil(book.minutes / card.minutes),
                  "day",
                  language,
                ),
              })}
            </p>
          )
        }
      />
    </>
  );
}
