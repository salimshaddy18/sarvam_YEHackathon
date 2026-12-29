"use client";

import { useState } from "react";
import { Button, buttonStyle } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useI18n } from "@/lib/i18n/client";
import type { Review } from "./storage";

type Props = {
  liked: boolean;
  review: Review | null;
  /** Left out for books that we do not have: those are only reviewed. */
  onLike?: () => void;
  onReview: (review: Review | null) => boolean;
};

/** Like and review the whole book. */
export function BookSheet({ liked, review, onLike, onReview }: Props) {
  const { messages } = useI18n();
  const t = messages.marks;
  const [text, setText] = useState(review?.text ?? "");
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [status, setStatus] = useState({ message: "", failed: false });

  return (
    <>
      {onLike && (
        <button
          type="button"
          aria-pressed={liked}
          onClick={onLike}
          className={`mb-6 w-full aria-pressed:border-accent aria-pressed:text-accent ${buttonStyle("quiet")}`}
        >
          {liked ? t.liked : t.like}
        </button>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim() || !rating)
            return setStatus({ message: t.reviewIncomplete, failed: true });
          const saved = onReview({ rating, text: text.trim() });
          setStatus({
            message: saved ? t.reviewSaved : t.notSaved,
            failed: !saved,
          });
        }}
      >
        <fieldset>
          <legend className="text-sm font-medium">{t.rating}</legend>
          <div className="mt-1 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="flex min-h-12 cursor-pointer items-center justify-center rounded-control border border-line transition-transform duration-(--fast) ease-glide has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-accent active:scale-[0.98]"
              >
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  className="sr-only"
                />
                {value}
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="review" className="mt-4 block text-sm font-medium">
          {t.yourReview}
        </label>
        <textarea
          id="review"
          rows={3}
          maxLength={1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="mt-1 w-full rounded-control border border-muted bg-surface px-4 py-2"
        />
        <p
          role="status"
          className={`text-sm ${status.failed ? "text-danger" : "text-muted"}`}
        >
          {status.message}
        </p>
        <Button className="mt-2 w-full">
          {review ? t.updateReview : t.saveReview}
        </Button>
        {review && (
          <ConfirmButton
            label={t.deleteReview}
            text={t.deleteAsk}
            keep={t.keep}
            onYes={() => {
              if (!onReview(null)) return false;
              setText("");
              setRating(0);
              setStatus({ message: t.reviewDeleted, failed: false });
            }}
            className="mt-2 min-h-12 w-full cursor-pointer text-sm font-medium text-danger"
          />
        )}
      </form>
    </>
  );
}
