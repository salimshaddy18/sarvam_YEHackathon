import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAuthor, WikipediaLink } from "@/components/author/AuthorNote";
import { ReviewList, ReviewSummary } from "@/components/author/ReviewList";
import { Shelf } from "@/components/library/Shelf";
import { FavouriteButton } from "@/components/profile/FavouriteButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { getReviews } from "@/lib/books/feedback";
import { getAllBooks } from "@/lib/books/library";
import { averageOf } from "@/lib/books/shared";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { requireMe, requireUser } from "@/lib/session";

async function findAuthor(slug: string) {
  const language = await getLanguage();
  const [author, all] = await Promise.all([
    getAuthor(slug, language),
    getAllBooks(),
  ]);
  const books = all.filter((book) => book.authorSlug === slug);
  const name = author?.name || books[0]?.author;
  if (!author || !name) notFound();
  return { author, books, name, language };
}

export async function generateMetadata({
  params,
}: PageProps<"/author/[slug]">): Promise<Metadata> {
  // The layout sends visitors to log in; do not answer "not found" first.
  await requireMe();
  const { name } = await findAuthor((await params).slug);
  return { title: `${name} · BookedIn` };
}

/** Who wrote it, everything they wrote, and what readers think of it. */
export default async function AuthorPage({
  params,
}: PageProps<"/author/[slug]">) {
  const { slug } = await params;
  await requireMe();
  const [user, { author, books, name, language }] = await Promise.all([
    requireUser(),
    findAuthor(slug),
  ]);
  const t = (await getMessages()).author;
  const reviews = await getReviews(books, language);
  const average = averageOf(reviews ?? []);

  return (
    <PageTransition>
      <main className="px-6 pt-8 lg:pt-12">
        <div className="mx-auto max-w-[720px] text-center">
          <h1 className="font-serif text-title font-medium text-balance break-words">
            {name}
          </h1>
          {(author.years || author.member) && (
            <p className="mt-1 text-muted">
              {author.member ? t.here : author.years}
            </p>
          )}
          <div
            aria-hidden
            className="mx-auto mt-4 w-12 border-t-[3px] border-double border-muted"
          />
          {author.about ? (
            <p className="mt-6 text-left font-serif text-book break-words whitespace-pre-line">
              {author.about}
            </p>
          ) : (
            <p className="mt-6 text-muted">
              {fill(author.member ? t.noAbout : t.unknownAuthor, { name })}
            </p>
          )}
          {author.wikipedia && (
            <p className="mt-2 text-left">
              <WikipediaLink href={author.wikipedia} label={t.wikipedia} />
            </p>
          )}
          {slug !== user.id && (
            <FavouriteButton
              username={user.username}
              onDevice={user.id === null}
              author={slug}
            />
          )}
        </div>

        {books.length > 0 && (
          <div className="mt-12">
            <Shelf title={fill(t.allBooks, { name })} books={books} />
          </div>
        )}

        <section
          aria-labelledby="reviews"
          className="mx-auto mt-16 max-w-[720px]"
        >
          <h2 id="reviews" className="font-serif text-section font-medium">
            {t.reviews}
          </h2>
          {reviews === null ? (
            <p role="alert" className="mt-2 text-danger">
              {t.failed}
            </p>
          ) : average === null ? (
            <p className="mt-2 text-muted">{t.noReviewsShort}</p>
          ) : (
            <>
              <ReviewSummary
                average={average}
                count={reviews.length}
                t={t}
                language={language}
              />
              <ReviewList
                reviews={reviews.slice(0, 20)}
                titles={Object.fromEntries(
                  books.map((book) => [book.slug, book.title]),
                )}
                t={t}
                language={language}
              />
            </>
          )}
        </section>
      </main>
    </PageTransition>
  );
}
