import { ArrowLeft, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OpeningBook } from "@/components/library/OpeningBook";
import { Shelf } from "@/components/library/Shelf";
import { buttonStyle } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatMinutes, getBooks } from "@/lib/books";
import { getCard, getName } from "@/lib/card-store";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireUser } from "@/lib/session";

async function findBook(slug: string) {
  const language = await getLanguage();
  const messages = await getMessages();
  const books = getBooks(language, messages);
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
  const { q, genre } = await searchParams;
  const user = await requireUser();
  const { book, books, language, messages } = await findBook(slug);
  const t = messages.book;

  const page = Math.min((await getProgress(user))[slug] ?? 0, book.pages);
  const finished = page === book.pages;
  const place = finished
    ? t.finished
    : page > 0
      ? fill(t.progress, { page, pages: book.pages })
      : t.notStarted;

  // Back to the same search, with this book in view.
  const query = new URLSearchParams();
  if (typeof q === "string") query.set("q", q);
  if (typeof genre === "string") query.set("genre", genre);
  const back = `/library${query.size ? `?${query}` : ""}#${slug}`;

  const number = new Intl.NumberFormat(`${language}-u-nu-latn`);
  const facts = [
    [t.pages, number.format(book.pages)],
    [t.time, formatMinutes(book.minutes, language)],
    ...(book.year ? [[t.published, String(book.year)]] : []),
    [t.textLanguage, t.english],
  ];
  const more = books.filter(
    (other) => other.slug !== slug && other.genres.includes(book.genres[0]),
  );

  return (
    <PageTransition>
      <main className="px-6">
        <Link
          href={back}
          prefetch
          className="group mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft
            aria-hidden
            size={20}
            strokeWidth={1.5}
            className="transition-transform duration-(--base) ease-glide group-hover:-translate-x-1"
          />
          {t.back}
        </Link>

        <div className="mt-4 grid gap-8 lg:mt-8 lg:grid-cols-[560px_1fr] lg:gap-12">
          <div>
            <OpeningBook
              key={slug}
              book={book}
              owner={await getName(user)}
              card={await getCard(user)}
            />
            <p className="mt-4 text-center text-sm text-muted">
              <a
                href={book.cover.url}
                className="underline decoration-line underline-offset-4 hover:decoration-muted"
              >
                {fill(
                  book.cover.kind === "cover" ? t.originalCover : t.titlePage,
                  { year: book.cover.year },
                )}
              </a>
            </p>
            <p className="mt-1 text-center text-sm text-muted">
              <a
                href={book.art.url}
                className="underline decoration-line underline-offset-4 hover:decoration-muted"
              >
                {fill(t.painting, {
                  title: book.art.title,
                  artist: book.art.artist,
                })}
              </a>
            </p>
          </div>

          <div>
            <h1 className="font-serif text-title font-medium text-balance">
              {book.title}
            </h1>
            <p className="mt-1 text-muted">{book.author}</p>
            <ul aria-label={t.genre} className="mt-4 flex flex-wrap gap-2">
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
            <p className="mt-6 font-serif text-book text-pretty">
              {book.blurb}
            </p>

            <div className="mt-6">
              <p className="mb-2 text-sm text-muted">{place}</p>
              <ProgressBar value={page / book.pages} label={place} />
            </div>
            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
              <Link
                href={`/read/${slug}`}
                prefetch
                className={`${buttonStyle("primary")}`}
              >
                {finished ? t.again : page > 0 ? t.continue : t.start}
              </Link>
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
            </div>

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
            <p className="mt-6 text-sm text-muted">
              <a
                href={book.sourceUrl}
                className="underline decoration-line underline-offset-4 hover:decoration-muted"
              >
                {t.source}
              </a>
            </p>
          </div>
        </div>

        {more.length > 0 && (
          <div className="mt-16">
            <Shelf title={t.more} books={more} still />
          </div>
        )}
      </main>
    </PageTransition>
  );
}
