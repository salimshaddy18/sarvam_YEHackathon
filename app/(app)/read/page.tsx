import type { Metadata } from "next";
import { ArrowDown, ChevronDown } from "lucide-react";
import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { CoverMorph } from "@/components/library/CoverMorph";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageTransition } from "@/components/ui/PageTransition";
import { getPartners, getRelays } from "@/components/reading/relay/relays";
import { RelaySection } from "@/components/reading/relay/RelaySection";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getAllBooks } from "@/lib/books/library";
import { fill } from "@/lib/i18n/languages";
import { formatPart } from "@/lib/i18n/format";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireMe, requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).dock.reading} · BookedIn` };
}

/** So many books show at once. The others open with a tap. */
const shown = 3;

/**
 * The books on your table, and the relays you read with friends. On a wide
 * screen they lie side by side, like the two pages of an open book.
 */
export default async function ReadingPage() {
  const me = await requireMe();
  const [messages, books, progress, relays] = await Promise.all([
    getMessages(),
    getAllBooks(),
    getProgress(me),
    getRelays(me),
    // RelaySection needs them.
    getPartners(me),
    requireUser(),
  ]);
  const done = books.filter((book) => (progress[book.slug] ?? 0) >= book.pages);
  const open = Object.entries(progress).flatMap(([slug, page]) => {
    const book = books.find((known) => known.slug === slug);
    return book && page < book.pages ? [{ book, page }] : [];
  });
  const t = messages.reading;
  const language = await getLanguage();
  const turns = relays?.some(({ turn }) => turn);

  const card = ({ book, page }: (typeof open)[number]) => {
    const place = fill(messages.book.done, {
      done: formatPart(page / book.pages, language),
    });
    return (
      <li key={book.slug}>
        <Link
          href={`/read/${book.slug}`}
          prefetch
          className="flex items-center gap-4 rounded-control border border-line p-4 transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
        >
          <CoverMorph slug={book.slug}>
            <div className="w-20 shrink-0">
              <Cover book={book} />
            </div>
          </CoverMorph>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-section font-medium break-words">
              {book.title}
            </p>
            <p className="mt-1 text-sm text-muted">{book.author}</p>
            <p className="mt-3 mb-2 text-sm text-muted">{place}</p>
            <ProgressBar value={page / book.pages} label={place} />
            <p className="mt-3 text-sm font-medium text-accent">
              {messages.book.continue}
            </p>
          </div>
        </Link>
      </li>
    );
  };

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
        <h1 className="text-center font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        {/* On a phone the relay is further down, so this leads there. */}
        <a
          href="#relay"
          className="mx-auto mt-2 flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-accent lg:hidden"
        >
          {messages.relay.title}
          {turns && ` · ${messages.relay.yourTurn}`}
          <ArrowDown aria-hidden size={20} strokeWidth={1.5} />
        </a>
        <div className="mt-4 grid grid-cols-1 gap-12 lg:mt-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-0 lg:gap-y-8">
          <div className="min-w-0 lg:pr-8">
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
              <ul className="grid grid-cols-1 gap-4">
                {open.slice(0, shown).map(card)}
              </ul>
            )}
            {open.length > shown && (
              <details className="group mt-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-accent [&::-webkit-details-marker]:hidden">
                  {fill(t.more, { count: open.length - shown })}
                  <ChevronDown
                    aria-hidden
                    size={20}
                    strokeWidth={1.5}
                    className="transition-transform duration-(--base) ease-glide group-open:rotate-180"
                  />
                </summary>
                <ul className="mt-2 grid grid-cols-1 gap-4">
                  {open.slice(shown).map(card)}
                </ul>
              </details>
            )}
          </div>
          <section
            id="relay"
            className="min-w-0 scroll-mt-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l lg:border-line lg:pl-8"
          >
            <div className="lg:sticky lg:top-20">
              <RelaySection
                user={me}
                reading={open.map(({ book }) => book.slug)}
              />
            </div>
          </section>
          <section className="min-w-0 lg:pr-8">
            <h2 className="font-serif text-section font-medium">
              {t.finished}
            </h2>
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
        </div>
      </main>
    </PageTransition>
  );
}
