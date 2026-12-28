import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AboutForm } from "@/components/author/AboutForm";
import { LineNotes } from "@/components/author/LineNotes";
import { ReviewList } from "@/components/author/ReviewList";
import { TakeDown } from "@/components/author/TakeDown";
import { BookLink } from "@/components/library/BookLink";
import { buttonStyle } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import {
  getAbout,
  getLineNotes,
  getMyCounts,
  getReviews,
} from "@/lib/books/feedback";
import { getAllBooks } from "@/lib/books/library";
import { averageOf } from "@/lib/books/shared";
import { localeOf } from "@/lib/i18n/format";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { canPublish, requireMe, requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).author.deskTitle} · BookedIn` };
}

/** An author's own books, and everything readers said about them. */
export default async function DeskPage({
  searchParams,
}: PageProps<"/author/desk">) {
  const reader = await requireMe();
  const [user, language, messages, all, me, counts] = await Promise.all([
    requireUser(),
    getLanguage(),
    getMessages(),
    getAllBooks(),
    reader.id ? getAbout(reader.id) : null,
    getMyCounts(),
  ]);
  // The publishing page explains why they need an account.
  if (!canPublish(user)) redirect("/author/desk/new");
  const picked = (await searchParams).book;
  const t = messages.author;

  const mine = all.filter((book) => book.authorSlug === user.id);
  const only = mine.find((book) => book.slug === picked);
  const shown = only ? [only] : mine;
  const [reviews, notes] = await Promise.all([
    getReviews(mine, language),
    getLineNotes(
      shown.map((book) => book.slug),
      50,
    ),
  ]);

  const number = new Intl.NumberFormat(localeOf(language), {
    maximumFractionDigits: 1,
  });
  const bySlug = Object.fromEntries(mine.map((book) => [book.slug, book]));
  const latest = (reviews ?? []).filter((review) =>
    shown.some((book) => book.slug === review.book),
  );
  const chip = (on: boolean) =>
    `inline-flex min-h-11 max-w-60 shrink-0 items-center rounded-control border px-4 text-sm font-medium ${on ? "border-accent bg-surface text-accent" : "border-line text-muted hover:border-muted"}`;

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
        <div className="text-center">
          <h1 className="font-serif text-title font-medium text-balance">
            {t.deskTitle}
          </h1>
          <p className="mt-2 text-muted">
            {mine.length > 0 ? t.deskText : t.noBooks}
          </p>
          <Link
            href="/author/desk/new"
            prefetch
            className={`mt-6 ${buttonStyle("primary")}`}
          >
            {t.publish}
          </Link>
        </div>

        {mine.length > 0 && (
          <ul className="mt-12 grid gap-12 sm:grid-cols-2">
            {mine.map((book) => {
              const count = counts.get(book.slug);
              const average = averageOf(
                (reviews ?? []).filter((review) => review.book === book.slug),
              );
              const facts = [
                [t.readers, number.format(count?.readers ?? 0)],
                [t.likes, number.format(count?.likes ?? 0)],
                [t.rating, average === null ? "–" : number.format(average)],
              ];
              return (
                <li key={book.slug} className="flex gap-8">
                  <BookLink book={book} />
                  <div className="min-w-0 flex-1 pt-2">
                    <dl className="grid gap-3">
                      {facts.map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-sm text-muted">{label}</dt>
                          <dd className="font-serif text-section font-medium">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <TakeDown slug={book.slug} title={book.title} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {mine.length > 0 && (
          <div className="mt-16 border-t border-line pt-8">
            {mine.length > 1 && (
              <nav
                aria-label={t.allYours}
                className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]"
              >
                <Link
                  href="/author/desk"
                  scroll={false}
                  aria-current={only ? undefined : "true"}
                  className={chip(!only)}
                >
                  {t.allYours}
                </Link>
                {mine.map((book) => (
                  <Link
                    key={book.slug}
                    href={`/author/desk?book=${book.slug}`}
                    scroll={false}
                    aria-current={only === book ? "true" : undefined}
                    className={chip(only === book)}
                  >
                    <span className="truncate">{book.title}</span>
                  </Link>
                ))}
              </nav>
            )}
            <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-2">
              <section aria-labelledby="reviews" className="min-w-0">
                <h2
                  id="reviews"
                  className="font-serif text-section font-medium"
                >
                  {t.latestReviews}
                </h2>
                {reviews === null ? (
                  <p role="alert" className="mt-2 text-danger">
                    {t.failed}
                  </p>
                ) : latest.length === 0 ? (
                  <p className="mt-2 text-muted">{t.noFeedback}</p>
                ) : (
                  <ReviewList
                    reviews={latest}
                    titles={Object.fromEntries(
                      mine.map((book) => [book.slug, book.title]),
                    )}
                    t={t}
                    language={language}
                  />
                )}
              </section>
              <section aria-labelledby="notes" className="min-w-0">
                <h2 id="notes" className="font-serif text-section font-medium">
                  {t.latestNotes}
                </h2>
                {notes === null ? (
                  <p role="alert" className="mt-2 text-danger">
                    {t.failed}
                  </p>
                ) : notes.length === 0 ? (
                  <p className="mt-2 text-muted">{t.noFeedback}</p>
                ) : (
                  <LineNotes
                    notes={notes}
                    books={bySlug}
                    showTitles={mine.length > 1}
                    t={t}
                    language={language}
                  />
                )}
                <p className="mt-4 text-sm text-muted">{t.privateNote}</p>
              </section>
            </div>
          </div>
        )}

        <div className="mx-auto mt-16 max-w-[640px] border-t border-line pt-8">
          <AboutForm about={me?.about ?? ""} />
        </div>
      </main>
    </PageTransition>
  );
}
