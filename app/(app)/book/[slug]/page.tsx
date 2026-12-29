import { ArrowLeft, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthor } from "@/components/author/AuthorNote";
import { BookReviews } from "@/components/author/BookReviews";
import { LineNotes } from "@/components/author/LineNotes";
import { Rating } from "@/components/author/Rating";
import { BookSharing } from "@/components/library/BookSharing";
import { OpeningBook } from "@/components/library/OpeningBook";
import { ShareBook } from "@/components/library/ShareBook";
import { Shelf } from "@/components/library/Shelf";
import { TalkToBook } from "@/components/library/TalkToBook";
import { buttonStyle } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatMinutes } from "@/lib/books";
import { getLineNotes, getReviews, readReviews } from "@/lib/books/feedback";
import { getAllBooks } from "@/lib/books/library";
import { averageOf } from "@/lib/books/shared";
import { getSending, getSharing } from "@/lib/books/sharing";
import { getCard, getName } from "@/lib/card-store";
import { formatPart, languageName, localeOf } from "@/lib/i18n/format";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireMe, requireUser } from "@/lib/session";

/** The two sides of the page on wide screens. */
const left = "lg:float-left lg:clear-left lg:w-[560px]";
const right = "lg:float-right lg:clear-right lg:w-[calc(100%-608px)]";

async function findBook(slug: string) {
  const language = await getLanguage();
  const messages = await getMessages();
  const books = await getAllBooks();
  const book = books.find((candidate) => candidate.slug === slug);
  if (!book) notFound();
  return { book, books, language, messages };
}

export async function generateMetadata({
  params,
}: PageProps<"/book/[slug]">): Promise<Metadata> {
  const { book } = await findBook((await params).slug);
  return { title: `${book.title} · BookedIn`, description: book.blurb };
}

export default async function BookPage({
  params,
  searchParams,
}: PageProps<"/book/[slug]">) {
  const { slug } = await params;
  const { q, genre, talk } = await searchParams;
  const me = await requireMe();
  // Asked for early: the reviews do not have to wait for the book.
  void readReviews(slug);
  const [user, { book, books, language, messages }, progress, notes, card] =
    await Promise.all([
      requireUser(),
      findBook(slug),
      getProgress(me),
      getLineNotes([slug], 20),
      getCard(me),
    ]);
  const t = messages.book;
  const about = messages.author;
  const { classic } = book;

  const [author, reviews, sending, friends] = await Promise.all([
    getAuthor(book.authorSlug, language),
    getReviews([book], language),
    // A private book has its own, stricter sharing.
    book.addedBy ? null : getSending(slug, me),
    book.addedBy && book.addedBy.id === user.id
      ? getSharing(slug, user.id)
      : null,
  ]);
  const average = averageOf(reviews ?? []);
  const isMine = user.id === book.authorSlug;

  const page = Math.min(progress[slug] ?? 0, book.pages);
  const finished = page === book.pages;
  const place = finished
    ? t.finished
    : page > 0
      ? fill(t.done, { done: formatPart(page / book.pages, language) })
      : t.notStarted;

  // Back to the same search, with this book in view.
  const query = new URLSearchParams();
  if (typeof q === "string") query.set("q", q);
  if (typeof genre === "string") query.set("genre", genre);
  const back = `/library${query.size ? `?${query}` : ""}#${slug}`;

  const number = new Intl.NumberFormat(localeOf(language));
  const facts = [
    [t.pages, number.format(book.pages)],
    [t.time, formatMinutes(book.minutes, language)],
    ...(book.year ? [[t.published, String(book.year)]] : []),
    [
      t.textLanguage,
      languageName(book.textLanguage, language),
    ],
  ];
  const byAuthor = books.filter(
    (other) =>
      other.slug !== slug &&
      other.authorSlug !== "" &&
      other.authorSlug === book.authorSlug,
  );
  const more = books.filter(
    (other) =>
      other.slug !== slug &&
      other.authorSlug !== book.authorSlug &&
      other.genres.includes(book.genres[0]),
  );

  const credits = classic && (
    <>
      <p className="text-sm text-muted">
        <a
          href={classic.cover.url}
          className="underline decoration-line underline-offset-4 hover:decoration-muted"
        >
          {fill(
            classic.cover.kind === "cover" ? t.originalCover : t.titlePage,
            { year: classic.cover.year },
          )}
        </a>
      </p>
      <p className="mt-1 text-sm text-muted">
        <a
          href={classic.art.url}
          className="underline decoration-line underline-offset-4 hover:decoration-muted"
        >
          {fill(t.painting, {
            title: classic.art.title,
            artist: classic.art.artist,
          })}
        </a>
      </p>
    </>
  );

  return (
    <PageTransition>
      <main className="px-6">
        <Link
          href={back}
          prefetch
          className="group mt-2 inline-flex min-h-11 lg:mt-4 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft
            aria-hidden
            size={20}
            strokeWidth={1.5}
            className="transition-transform duration-(--base) ease-glide group-hover:-translate-x-1"
          />
          {t.back}
        </Link>

        {/* Floats let each side flow at its own height, so a short one leaves no
            hole. The order stays right for phones and screen readers. */}
        <div className="mt-2 flow-root lg:mt-8">
          <div className={left}>
            <OpeningBook
              key={slug}
              book={book}
              owner={await getName(user)}
              card={card}
            />
            <div className="mt-4 hidden text-center lg:block">{credits}</div>
          </div>

          {/* On phones the way into the book comes right after its name, so
              nobody has to scroll for it. */}
          <div className={`mt-4 flex flex-col lg:mt-0 ${right}`}>
            <h1 className="text-center font-serif text-title font-medium text-balance lg:text-left">
              {book.title}
            </h1>
            <p className="flex flex-wrap items-center justify-center gap-x-6 lg:mt-1 lg:justify-start">
              {book.authorSlug ? (
                <Link
                  href={`/author/${book.authorSlug}`}
                  prefetch
                  className="inline-flex min-h-11 min-w-0 items-center text-accent underline decoration-line underline-offset-4 hover:decoration-accent"
                >
                  {book.author}
                </Link>
              ) : (
                <span className="inline-flex min-h-11 items-center">
                  {book.author}
                </span>
              )}
              {average !== null && (
                <a
                  href="#reviews"
                  className="inline-flex min-h-11 items-center"
                >
                  <Rating
                    value={average}
                    outOf={about.outOf}
                    language={language}
                  />
                </a>
              )}
            </p>
            <div className="mt-2 grid grid-cols-[repeat(2,minmax(max-content,1fr))] gap-3 max-sm:[&_button]:px-3 max-sm:*:px-3 sm:flex lg:order-3 lg:mt-6 sm:flex-wrap">
              <Link
                href={`/read/${slug}`}
                prefetch
                className={`col-span-2 ${buttonStyle("primary")}`}
              >
                {finished ? t.again : page > 0 ? t.continue : t.start}
              </Link>
              {classic && (
                <a
                  href={`/downloads/${slug}.epub`}
                  download={`${book.originalTitle}.epub`}
                  className={`group gap-2 ${buttonStyle("quiet")}`}
                >
                  <Download
                    aria-hidden
                    size={20}
                    strokeWidth={1.5}
                    className="transition-transform duration-(--base) ease-glide group-hover:translate-y-0.5"
                  />
                  {t.download}
                </a>
              )}
              {sending && (
                <ShareBook
                  key={slug}
                  slug={slug}
                  title={book.title}
                  friends={sending}
                />
              )}
            </div>

            <div className="mt-4 lg:order-4 lg:mt-6">
              <TalkToBook
                talking={talk !== undefined}
                key={slug}
                book={{
                  slug,
                  title: book.title,
                  author: book.author,
                  cover: book.cover,
                  genres: book.genres,
                }}
              />
            </div>

            <div className="mt-6 lg:order-5">
              <p className="mb-2 text-sm text-muted">{place}</p>
              <ProgressBar value={page / book.pages} label={place} />
            </div>
            <p className="mt-6 lg:order-2 font-serif text-book text-pretty">
              {book.blurb}
            </p>
            <ul aria-label={t.genre} className="mt-4 flex lg:order-1 flex-wrap gap-2">
              {book.genres.map((name) => (
                <li key={name}>
                  <Link
                    href={`/library?genre=${name}`}
                    className="inline-flex min-h-11 items-center rounded-control border border-line px-4 text-sm font-medium text-muted hover:border-muted"
                  >
                    {messages.genres[name]}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="lg:order-6">
            {book.addedBy && (
              <BookSharing slug={slug} title={book.title} friends={friends} />
            )}

            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-line pt-6">
              {facts.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-sm text-muted">{name}</dt>
                  <dd className="mt-1 font-serif text-book font-medium">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            {classic && (
              <p className="mt-6 text-sm text-muted">
                <a
                  href={classic.sourceUrl}
                  className="underline decoration-line underline-offset-4 hover:decoration-muted"
                >
                  {t.source}
                </a>
              </p>
            )}
            <div className="mt-1 lg:hidden">{credits}</div>
            </div>
          </div>

          <section
            aria-labelledby="author"
            className={`mt-8 border-t border-line pt-6 lg:mt-12 lg:pt-8 ${left}`}
          >
            <h2 id="author" className="font-serif text-section font-medium">
              {about.about}
            </h2>
            <p className="mt-2 font-medium break-words">{book.author}</p>
            {author?.years && (
              <p className="text-sm text-muted">{author.years}</p>
            )}
            <p className="mt-2 line-clamp-4 font-serif text-book break-words lg:line-clamp-6">
              {author?.about ||
                fill(book.addedBy ? about.unknownAuthor : about.noAbout, {
                  name: book.author,
                })}
            </p>
            {book.authorSlug && (
              <Link
                href={
                  isMine
                    ? `/author/desk?book=${slug}`
                    : `/author/${book.authorSlug}`
                }
                prefetch
                className={`mt-4 ${buttonStyle("quiet")}`}
              >
                {isMine
                  ? about.openDesk
                  : fill(about.more, { name: book.author })}
              </Link>
            )}
          </section>
          <div className={`mt-8 border-t border-line pt-6 lg:mt-12 lg:pt-8 ${right}`}>
            <BookReviews
              slug={slug}
              username={user.username}
              userId={user.id}
              others={
                reviews && reviews.filter((review) => review.by.id !== user.id)
              }
              mine={isMine}
            />
          </div>

          <section
            aria-labelledby="lines"
            className={`mt-8 border-t border-line pt-6 lg:mt-12 lg:pt-8 ${left}`}
          >
            <h2 id="lines" className="font-serif text-section font-medium">
              {about.lines}
            </h2>
            {notes === null ? (
              <p role="alert" className="mt-2 text-danger">
                {about.failed}
              </p>
            ) : notes.length === 0 ? (
              <p className="mt-2 text-muted">
                {isMine ? about.noFeedback : about.noLines}
              </p>
            ) : (
              <>
                <p className="mt-2 text-muted">{about.linesHint}</p>
                <details>
                  <summary className="min-h-11 cursor-pointer content-center font-medium text-accent">
                    {about.showLines} ({number.format(notes.length)})
                  </summary>
                  <LineNotes
                    notes={notes}
                    books={{ [slug]: book }}
                    t={about}
                    language={language}
                  />
                </details>
              </>
            )}
          </section>
        </div>

        {byAuthor.length > 0 && (
          <div className="mt-12 lg:mt-16">
            <Shelf
              title={fill(about.moreBooks, { name: book.author })}
              books={byAuthor}
              still
            />
          </div>
        )}
        {more.length > 0 && (
          <div className="mt-12 lg:mt-16">
            <Shelf title={t.more} books={more} still />
          </div>
        )}
      </main>
    </PageTransition>
  );
}
