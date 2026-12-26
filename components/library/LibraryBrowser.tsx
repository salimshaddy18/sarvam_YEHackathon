"use client";

import { Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { flushSync } from "react-dom";
import { WeekShelf, type Habit } from "@/components/habit/WeekShelf";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Book } from "@/lib/books";
import { searchable, type Genre } from "@/lib/books/shared";
import { formatUnit } from "@/lib/card";
import { runUntil } from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Bookcase } from "./Bookcase";
import { BookLink } from "./BookLink";
import { Cover } from "./Cover";
import { CoverMorph } from "./CoverMorph";

/** Which copy of a book was tapped. Kept, so going back leads to that copy. */
type Taken = { slug: string; place: Genre | "reading" | null };
let lastTaken: Taken | null = null;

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
  // A book can be on the page more than once. The copy you tap is the one that
  // travels to the book page. Until then, it is the one on its own shelf.
  const [taken, setTaken] = useState(lastTaken);
  const isNamed = (book: Book, place: Taken["place"]) =>
    taken?.slug === book.slug
      ? taken.place === place
      : place === book.genres[0];

  function take(book: Book, place: Taken["place"]) {
    // The other copy must let go of the name before this one takes it.
    flushSync(() => setTaken({ slug: book.slug, place: null }));
    lastTaken = { slug: book.slug, place };
    setTaken(lastTaken);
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
  const found = books.filter(
    (book) =>
      (!filter.genre || book.genres.includes(filter.genre)) &&
      words.every((word) => book.searchText.includes(word)),
  );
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
            {fill(t.results, { count: found.length })}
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
            <div className="py-12 text-center">
              <h2 className="font-serif text-section font-medium">
                {t.emptyTitle}
              </h2>
              <p className="mt-2 text-muted">{t.emptyText}</p>
              <Button
                variant="quiet"
                className="mt-6"
                onClick={() => change({ search: "", genre: null })}
              >
                {t.emptyAction}
              </Button>
            </div>
          )}
        </section>
      ) : (
        <div>
          <div className="-mx-4 mt-6 sm:mx-0">
            <Bookcase
              books={books}
              genres={genres}
              isNamed={isNamed}
              onTake={take}
            />
          </div>
          {habit && (
            <div className="mt-12">
              <WeekShelf {...habit} books={books} />
            </div>
          )}
          {reading.length > 0 && (
            <section aria-labelledby="continue" className="mt-12">
              <h2 id="continue" className="font-serif text-section font-medium">
                {t.continueReading}
              </h2>
              <ul className="-mx-6 mt-4 flex gap-4 overflow-x-auto px-6 [scrollbar-width:none]">
                {reading.map((book) => {
                  const place = fill(messages.book.progress, {
                    page: progress[book.slug],
                    pages: book.pages,
                  });
                  return (
                    <li
                      key={book.slug}
                      className="w-[min(320px,80vw)] shrink-0"
                    >
                      <Link
                        href={`/read/${book.slug}`}
                        id={isNamed(book, "reading") ? book.slug : undefined}
                        prefetch
                        onNavigate={() => take(book, "reading")}
                        className="flex items-center gap-4 rounded-control border border-line p-4 transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
                      >
                        <div className="w-16 shrink-0">
                          <CoverMorph
                            slug={book.slug}
                            active={isNamed(book, "reading")}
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
        </div>
      )}
    </>
  );
}
