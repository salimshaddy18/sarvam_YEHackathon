import Link from "next/link";
import type { Review } from "@/lib/books/feedback";
import { fill, type Language } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { Rating } from "./Rating";

/** The day something was written, the same on the server and in the browser. */
export const formatDay = (at: string, language: Language) =>
  new Intl.DateTimeFormat(`${language}-u-nu-latn`, {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(at));

export function ReviewList({
  reviews,
  titles,
  onePerson = false,
  t,
  language,
}: {
  reviews: Review[];
  /** Names of the books, when the list covers more than one. */
  titles?: Record<string, string>;
  /** All by the same reader: name the book instead of the person. */
  onePerson?: boolean;
  t: Messages["author"];
  language: Language;
}) {
  return (
    <ul className="mt-4 divide-y divide-line">
      {reviews.map((review) => (
        <li key={`${review.book} ${review.by.id}`} className="py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="min-w-0 font-medium break-words">
              {onePerson ? (
                <Link href={`/book/${review.book}`}>
                  {titles?.[review.book]}
                </Link>
              ) : review.sample ? (
                <Link
                  href={`/reader/${review.by.id}`}
                  className="underline decoration-line underline-offset-4 hover:decoration-accent"
                >
                  {review.by.name}
                </Link>
              ) : (
                review.by.name
              )}
            </p>
            <Rating value={review.rating} outOf={t.outOf} language={language} />
          </div>
          <p className="text-sm text-muted">
            {[
              !onePerson && titles?.[review.book],
              review.sample && t.sample,
              review.at && formatDay(review.at, language),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p
            lang={review.language}
            className="mt-2 font-serif text-[18px] leading-7 break-words whitespace-pre-line"
          >
            {review.text}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** How many reviews, and what they come to. */
export function ReviewSummary({
  average,
  count,
  t,
  language,
}: {
  average: number;
  count: number;
  t: Messages["author"];
  language: Language;
}) {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-4">
      <Rating value={average} outOf={t.outOf} language={language} large />
      <span className="text-sm text-muted">{fill(t.ratings, { count })}</span>
    </p>
  );
}
