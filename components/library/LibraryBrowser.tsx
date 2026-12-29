"use client";

import {
  Headphones,
  MessageCircle,
  Plus,
  Search,
  Swords,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { flushSync } from "react-dom";
import { WeekShelf, type Habit } from "@/components/habit/WeekShelf";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Book } from "@/lib/books";
import { leastLetters } from "@/lib/books/elsewhere";
import { searchable, soundsLike, type Genre } from "@/lib/books/shared";
import { formatPart, formatUnit } from "@/lib/i18n/format";
import { runUntil } from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { BookLink } from "./BookLink";
import { Cover } from "./Cover";
import { CoverMorph } from "./CoverMorph";
import { Elsewhere } from "./Elsewhere";
import { Shelf } from "./Shelf";

/** What this app does that others do not, for someone new. */
const firsts = [
  { id: "tryTalk", href: "/book/sherlock-holmes?talk", Icon: MessageCircle },
  { id: "tryListen", href: "/read/alice-in-wonderland", Icon: Headphones },
  { id: "tryPlay", href: "/battle", Icon: Swords },
] as const;

type Filter = { search: string; genre: Genre | null };

const toQuery = ({ search, genre }: Filter) => {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (genre) params.set("genre", genre);
  return params.size ? `?${params}` : "";
};

export function LibraryBrowser({
  books,
  progress,
  name,
  genres,
  habit,
  initial,
}: {
  books: Book[];
  progress: Record<string, number>;
  name: string;
  /** Every genre, with the reader's favourites first. */
  genres: Genre[];
  /** Null for the local test account, which keeps no reading days. */
  habit: Habit | null;
  initial: Filter;
}) {
  const { language, messages } = useI18n();
  const t = messages.library;
  const [filter, setFilter] = useState(initial);
  // A book you are reading shows up twice. The copy you tap is the one that
  // glides to the book page.
  const [lifted, setLifted] = useState<string | null>(null);
  const [gliding, setGliding] = useState<string | null>(null);

  function lift(slug: string) {
    // The shelf copy must let go of the name before this copy takes it.
    flushSync(() => setLifted(slug));
    setGliding(slug);
  }

  // Keep the address in step, so going back to the library restores it.
  function change(next: Partial<Filter>) {
    const updated = { ...filter, ...next };
    setFilter(updated);
    window.history.replaceState(null, "", `/library${toQuery(updated)}`);
  }

  const query = toQuery(filter);
  const run = habit
    ? runUntil(habit.today, new Set(habit.days.map(({ day }) => day)))
    : 0;
  const words = searchable(filter.search).split(/\s+/).filter(Boolean);
  const inGenre = books.filter(
    (book) => !filter.genre || book.genres.includes(filter.genre),
  );
  const exact = inGenre.filter((book) =>
    words.every((word) => book.searchText.includes(word)),
  );
  // Nothing has these letters, so forgive a slip or two.
  const near =
    exact.length === 0 && words.length > 0
      ? inGenre.filter((book) => soundsLike(book.searchText, words))
      : [];
  const found = near.length > 0 ? near : exact;
  const elsewhere =
    !filter.genre && filter.search.trim().length >= leastLetters;
  const reading = books.filter(
    (book) => progress[book.slug] && progress[book.slug] < book.pages,
  );

  return (
    <>
      <div className="pt-4 text-center lg:flex lg:items-end lg:justify-between lg:gap-8 lg:text-left">
        <div>
          <p className="text-muted">
            {fill(t.welcome, { name })}
            {run > 0 && !query && (
              <>
                {" · "}
                <a
                  href="#week"
                  className="-my-3 inline-block py-3 font-medium text-accent"
                >
                  {fill(messages.habit.run, {
                    days: formatUnit(run, "day", language),
                  })}
                </a>
              </>
            )}
          </p>
          <h1 className="font-serif text-title font-medium text-balance">
            {t.title}
          </h1>
        </div>
        <div className="mx-auto mt-4 flex max-w-[560px] gap-2 lg:mx-0 lg:mt-0 lg:w-[520px] lg:shrink-0">
          <div className="group relative min-w-0 flex-1">
            <Search
              aria-hidden
              size={20}
              strokeWidth={1.5}
              className="absolute top-4 left-4 text-muted transition-transform duration-(--base) ease-glide group-focus-within:-rotate-12"
            />
            <input
              type="search"
              aria-label={t.search}
              placeholder={t.search}
              value={filter.search}
              onChange={(event) => change({ search: event.target.value })}
              className="h-[52px] w-full rounded-control border border-muted bg-surface pr-12 pl-12 text-ellipsis placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
            />
            {filter.search && (
              <button
                type="button"
                aria-label={t.clear}
                onClick={() => change({ search: "" })}
                className="absolute top-1 right-1 grid size-11 cursor-pointer place-items-center text-muted"
              >
                <X aria-hidden size={20} strokeWidth={1.5} />
              </button>
            )}
          </div>
          <Link
            href="/library/add"
            prefetch
            aria-label={messages.addBook.title}
            className="flex h-[52px] min-w-[52px] shrink-0 items-center justify-center gap-2 rounded-control border border-line text-sm font-medium hover:border-muted sm:px-4"
          >
            <Plus aria-hidden size={20} strokeWidth={1.5} />
            <span className="hidden sm:inline">{messages.addBook.title}</span>
          </Link>
        </div>
      </div>

      <div
        role="group"
        aria-label={t.genres}
        className="-mx-6 mt-4 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lg:flex-wrap lg:mx-0 lg:px-0 lg:overflow-visible"
      >
        {[null, ...genres].map((genre) => (
          <button
            key={genre ?? "all"}
            type="button"
            aria-pressed={filter.genre === genre}
            onClick={() => change({ genre })}
            className={`min-h-11 shrink-0 cursor-pointer rounded-control border px-4 text-sm font-medium transition-transform duration-(--fast) ease-glide active:scale-[0.98] ${filter.genre === genre ? "border-accent bg-surface text-accent" : "border-line text-muted hover:border-muted"}`}
          >
            {genre ? messages.genres[genre] : t.all}
          </button>
        ))}
      </div>

      {query ? (
        <section key={filter.genre} className="rise mt-12">
          <p role="status" className="text-muted">
            {near.length > 0 ? t.near : fill(t.results, { count: found.length })}
          </p>
          {found.length > 0 ? (
            <ul className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-12 lg:justify-start">
              {found.map((book) => (
                <li key={book.slug}>
                  <BookLink book={book} query={query} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              // Small when books from elsewhere follow below.
              tall={!elsewhere}
              kind="globe"
              title={t.emptyTitle}
              text={t.emptyText}
            >
              <Button
                variant="quiet"
                onClick={() => change({ search: "", genre: null })}
              >
                {t.emptyAction}
              </Button>
            </EmptyState>
          )}
          {elsewhere && <Elsewhere search={filter.search} ours={books} />}
        </section>
      ) : (
        <div>
          {reading.length < 2 && (
            <section aria-labelledby="try" className="mt-6">
              <h2 id="try" className="text-sm font-medium text-muted">
                {t.tryFirst}
              </h2>
              <ul className="mt-2 grid gap-2 sm:grid-cols-3">
                {firsts.map(({ id, href, Icon }) => (
                  <li key={id}>
                    <Link
                      href={href}
                      className="flex h-full min-h-12 items-center gap-3 rounded-control border border-line bg-surface px-4 py-2 font-medium transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
                    >
                      <Icon
                        aria-hidden
                        size={20}
                        strokeWidth={1.5}
                        className="shrink-0 text-accent"
                      />
                      {t[id]}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {reading.length > 0 && (
            <section aria-labelledby="continue" className="mt-8">
              <h2 id="continue" className="font-serif text-section font-medium">
                {t.continueReading}
              </h2>
              <ul className="-mx-6 mt-4 flex gap-4 overflow-x-auto px-6 [scrollbar-width:none]">
                {reading.map((book) => {
                  const place = fill(messages.book.done, {
                    done: formatPart(progress[book.slug] / book.pages, language),
                  });
                  return (
                    <li
                      key={book.slug}
                      className="w-[min(320px,80vw)] shrink-0"
                    >
                      <Link
                        href={`/read/${book.slug}`}
                        prefetch
                        onNavigate={() => lift(book.slug)}
                        className="flex items-center gap-4 rounded-control border border-line p-4 transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
                      >
                        <div className="w-16 shrink-0">
                          <CoverMorph
                            slug={book.slug}
                            active={gliding === book.slug}
                          >
                            <div>
                              <Cover book={book} />
                            </div>
                          </CoverMorph>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-serif font-medium">{book.title}</p>
                          <p className="mt-1 mb-4 text-sm text-muted">
                            {place}
                          </p>
                          <ProgressBar
                            value={progress[book.slug] / book.pages}
                            label={place}
                          />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <div className={`grid gap-12 lg:grid-cols-2 ${reading.length > 0 ? "mt-12" : "mt-8"}`}>
            {genres.map((genre) => (
              <div key={genre} className="min-w-0 first:lg:col-span-2">
                <Shelf
                  title={messages.genres[genre]}
                  books={books.filter((book) => book.genres[0] === genre)}
                  lifted={lifted}
                />
              </div>
            ))}
          </div>
          {habit && (
            <div className="mt-12">
              <WeekShelf {...habit} books={books} />
            </div>
          )}
        </div>
      )}
    </>
  );
}
