import { fail, sarvamKey } from "@/app/read/sarvam";
import { isWork } from "@/lib/books/elsewhere";
import { getReviews } from "@/lib/books/feedback";
import { getAllBooks } from "@/lib/books/library";
import { translateReview } from "@/lib/books/translations";
import { isLanguage } from "@/lib/i18n/languages";

/**
 * One review in the reader's language. It takes the name of a review, never its
 * words, so nobody can use it to translate or save anything else.
 */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;

  const { book, by, language } = await request.json().catch(() => ({}));
  if (!isLanguage(language)) return fail("bad-language", 400);
  const found =
    typeof book === "string" && isWork(book)
      ? { slug: book, authorSlug: "", addedBy: undefined }
      : (await getAllBooks()).find(({ slug }) => slug === book);
  const reviews = found && (await getReviews([found], language));
  const review = reviews?.find((candidate) => candidate.by.id === by);
  if (!review) return fail("not-found", 404);

  // Someone else may have asked for it a moment ago.
  const translation =
    review.translation ??
    (await translateReview(review, language, key, !found?.addedBy));
  return translation ? Response.json(translation) : fail("sarvam", 502);
}
