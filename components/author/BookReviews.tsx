"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookSheet } from "@/components/reading/BookSheet";
import { useShelf } from "@/components/reading/shelf";
import { noMarks } from "@/components/reading/storage";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Sheet } from "@/components/ui/Sheet";
import type { Review } from "@/lib/books/feedback";
import { isWork } from "@/lib/books/elsewhere";
import { averageOf } from "@/lib/books/shared";
import { useI18n } from "@/lib/i18n/client";
import { ReviewList, ReviewSummary } from "./ReviewList";

/** What readers think of one book, with your own review first. */
export function BookReviews({
  slug,
  username,
  userId,
  others,
  mine: isMyBook,
}: {
  slug: string;
  username: string;
  /** Null for the local test account. */
  userId: string | null;
  /** Everyone else's reviews. Null when they did not load. */
  others: Review[] | null;
  /** Authors do not review their own books. */
  mine: boolean;
}) {
  const { language, messages } = useI18n();
  const t = messages.author;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { shelf, act, problem } = useShelf(username, userId === null, slug);
  const marks = shelf?.books[slug] ?? noMarks;

  const yours =
    marks.review && !isMyBook
      ? [
          {
            book: slug,
            by: { id: "me", name: t.you },
            rating: marks.review.rating,
            text: marks.review.text,
            at: "",
          },
        ]
      : [];
  const reviews = [...yours, ...(others ?? [])];
  const average = averageOf(reviews);

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-title"
      className="scroll-mt-8"
    >
      <h2 id="reviews-title" className="font-serif text-section font-medium">
        {t.reviews}
      </h2>
      {average !== null && (
        <ReviewSummary
          average={average}
          count={reviews.length}
          t={t}
          language={language}
        />
      )}
      {others === null ? (
        <p role="alert" className="mt-2 text-danger">
          {t.failed}
        </p>
      ) : (
        reviews.length === 0 && (
          <div className="mt-4">
            <EmptyState kind="mug" text={isMyBook ? t.noReviewsShort : t.noReviews} />
          </div>
        )
      )}
      {problem && (
        <p role="alert" className="mt-2 text-danger">
          {messages.marks[problem]}
        </p>
      )}
      {!isMyBook && (
        <Button
          type="button"
          variant="quiet"
          className="mt-4"
          disabled={!shelf}
          onClick={() => setOpen(true)}
        >
          {marks.review ? t.change : t.write}
        </Button>
      )}
      <ReviewList reviews={reviews} t={t} language={language} />

      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          // The rating at the top of the page comes from the server.
          router.refresh();
        }}
        title={t.reviewTitle}
        closeLabel={messages.reader.closeSheet}
      >
        {open && (
          <BookSheet
            liked={marks.liked}
            review={marks.review}
            onLike={
              isWork(slug)
                ? undefined
                : () => act({ type: "like", book: slug, on: !marks.liked })
            }
            onReview={(review) => act({ type: "review", book: slug, review })}
          />
        )}
      </Sheet>
    </section>
  );
}
