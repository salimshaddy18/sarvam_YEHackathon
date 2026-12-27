import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { CoverMorph } from "@/components/library/CoverMorph";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageTransition } from "@/components/ui/PageTransition";
import { RelaySection } from "@/components/reading/relay/RelaySection";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getAllBooks } from "@/lib/books/library";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireUser } from "@/lib/session";

/** The books on your table. Tap one and it opens where you left it. */
export default async function ReadingPage() {
  const user = await requireUser();
  const messages = await getMessages();
  const books = await getAllBooks();
  const progress = await getProgress(user);
  const done = books.filter((book) => (progress[book.slug] ?? 0) >= book.pages);
  const open = Object.entries(progress).flatMap(
    ([slug, page]) => {
      const book = books.find((known) => known.slug === slug);
      return book && page < book.pages ? [{ book, page }] : [];
    },
  );
  const t = messages.reading;

  return (
    <PageTransition>
      <main className="mx-auto max-w-[720px] px-6 pt-8 lg:pt-12">
        <h1 className="text-center font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        {open.length === 0 ? (
          <EmptyState tall kind="lamp" text={t.empty}>
            <Link
              href="/library"
              transitionTypes={["back"]}
              className={buttonStyle("primary")}
            >
              {t.emptyAction}
            </Link>
          </EmptyState>
        ) : (
          <ul className="mt-8 grid gap-4">
            {open.map(({ book, page }) => {
              const place = fill(messages.book.progress, {
                page,
                pages: book.pages,
              });
              return (
                <li key={book.slug}>
                  <Link
                    href={`/read/${book.slug}`}
                    prefetch
                    className="flex items-center gap-6 rounded-control border border-line p-4 transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
                  >
                    <CoverMorph slug={book.slug}>
                      <div className="w-24 shrink-0">
                        <Cover book={book} />
                      </div>
                    </CoverMorph>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-section font-medium">
                        {book.title}
                      </p>
                      <p className="mt-1 text-sm text-muted">{book.author}</p>
                      <p className="mt-4 mb-2 text-sm text-muted">{place}</p>
                      <ProgressBar value={page / book.pages} label={place} />
                      <p className="mt-4 text-sm font-medium text-accent">
                        {messages.book.continue}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <RelaySection user={user} reading={open.map(({ book }) => book.slug)} />
        <section className="mt-12">
          <h2 className="font-serif text-section font-medium">{t.finished}</h2>
          {done.length === 0 ? (
            <p className="mt-2 text-muted">{t.noFinished}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {done.map((book) => (
                <li
                  key={book.slug}
                  className="flex flex-wrap items-center justify-between gap-x-4"
                >
                  <Link
                    href={`/book/${book.slug}`}
                    className="flex min-h-12 items-center text-accent"
                  >
                    {book.title}
                  </Link>
                  <Link
                    href={`/read/ending/${book.slug}`}
                    className="flex min-h-12 items-center text-sm font-medium text-accent"
                  >
                    {messages.ending.link}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </PageTransition>
  );
}
