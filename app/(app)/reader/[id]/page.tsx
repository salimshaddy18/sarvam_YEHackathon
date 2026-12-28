import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ReviewList } from "@/components/author/ReviewList";
import { ReaderBook } from "@/components/card/ReaderBook";
import { Cover } from "@/components/library/Cover";
import { Befriend } from "@/components/profile/Befriend";
import { Section } from "@/components/profile/Section";
import { PageTransition } from "@/components/ui/PageTransition";
import { getReviewsBy } from "@/lib/books/feedback";
import { getAllBooks } from "@/lib/books/library";
import { getSampleReviews, sampleReaders } from "@/lib/books/samples";
import { withTranslations } from "@/lib/books/translations";
import { titleOf } from "@/lib/card";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getReader, type Reader } from "@/lib/readers";
import { requireMe } from "@/lib/session";

/** A real person, or one of the samples. */
const findReader = cache(async (id: string): Promise<Reader> => {
  const sample = sampleReaders.find((reader) => reader.id === id);
  if (sample) return { ...sample, state: null, open: true, likes: [] };
  return (await getReader(id)) ?? notFound();
});

export async function generateMetadata({
  params,
}: PageProps<"/reader/[id]">): Promise<Metadata> {
  // The layout sends visitors to log in; do not answer "not found" first.
  await requireMe();
  return { title: `${(await findReader((await params).id)).name} · BookedIn` };
}

/**
 * Another reader's profile. Everyone sees the name and the cover. The rest
 * opens for friends, or for all if they chose that. The database decides.
 */
export default async function ReaderPage({
  params,
}: PageProps<"/reader/[id]">) {
  const me = await requireMe();
  const { id } = await params;
  if (id === me.id) redirect("/profile");
  const sample = sampleReaders.find((reader) => reader.id === id);
  const [reader, language, messages, books] = await Promise.all([
    findReader(id),
    getLanguage(),
    getMessages(),
    getAllBooks(),
  ]);
  const { name, card, state, open, likes } = reader;
  const { card: t, profile, author } = messages;
  const reviews = !open
    ? []
    : sample
      ? await withTranslations(
          getSampleReviews(books.map((book) => book.slug)).filter(
            (review) => review.by.id === id,
          ),
          language,
        )
      : // A private book of theirs is not here for everyone.
        (await getReviewsBy(id, language)).filter(({ book }) =>
          books.some(({ slug }) => slug === book),
        );
  const loved = books.filter(
    ({ slug }) =>
      likes.includes(slug) ||
      reviews.some(({ book, rating }) => rating === 5 && book === slug),
  );

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6">
        <Link
          href="/profile?tab=friends#readers"
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          {author.backToProfile}
        </Link>
        <div className="mt-4 mb-12 grid gap-8 md:grid-cols-[300px_1fr] md:items-center md:gap-16">
          <div className="mx-auto w-full max-w-[260px] md:max-w-none">
            <ReaderBook card={card} title={titleOf(card, t)} name={name} />
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-title font-medium break-words">
              {name}
            </h1>
            {sample && (
              <p className="mt-1 text-muted">{profile.sampleReader}</p>
            )}
            {!open && (
              <p className="mt-2 text-pretty text-muted">{profile.closed}</p>
            )}
            {!sample && state !== "friend" && (
              <div className="mt-6">
                {state === "asked" ? (
                  <p role="status" className="font-medium">
                    {profile.requestSent}
                  </p>
                ) : (
                  me.id && <Befriend id={id} asking={state === "asking"} />
                )}
              </div>
            )}
            {card.motto && (
              <p
                lang={sample?.language}
                className="mt-4 font-serif text-book break-words italic"
              >
                {card.motto}
              </p>
            )}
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
            {card.belovedBook && (
              <>
                <p className="mt-6 text-sm text-muted">{t.wornOut}</p>
                <p className="font-serif text-[18px] leading-7 font-medium break-words">
                  {card.belovedBook}
                </p>
              </>
            )}
          </div>
        </div>

        {card.genres.length > 0 && (
          <Section id="shelves" title={profile.favouriteShelves}>
            <ul className="flex flex-wrap gap-2">
              {card.genres.map((genre) => (
                <li key={genre}>
                  <Link
                    href={`/library?genre=${genre}`}
                    className="inline-flex min-h-11 items-center rounded-control border border-line px-4 text-sm font-medium text-accent hover:border-muted"
                  >
                    {messages.genres[genre]}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {loved.length > 0 && (
          <Section id="loved" title={profile.lovedBooks}>
            <ul className="flex flex-wrap gap-4 sm:gap-6">
              {loved.map((book) => (
                <li key={book.slug} className="w-20 sm:w-24">
                  <Link href={`/book/${book.slug}`} className="block">
                    <Cover book={book} />
                    <span className="mt-2 line-clamp-2 text-sm font-medium break-words">
                      {book.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {reviews.length > 0 && (
          <Section id="reviews" title={profile.reviews}>
            <div className="-mt-8">
              <ReviewList
                reviews={reviews}
                onePerson
                titles={Object.fromEntries(
                  books.map((book) => [book.slug, book.title]),
                )}
                t={author}
                language={language}
              />
            </div>
          </Section>
        )}
      </main>
    </PageTransition>
  );
}
