"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "./Sheet";
import type { Review } from "./storage";

type Props = {
  title: string;
  liked: boolean;
  review: Review | null;
  onLike: () => void;
  onReview: (review: Review | null) => boolean;
  onClose: () => void;
};

/** Like and review the whole book. */
export function BookSheet({
  title,
  liked,
  review,
  onLike,
  onReview,
  onClose,
}: Props) {
  const [text, setText] = useState(review?.text ?? "");
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [status, setStatus] = useState({ message: "", failed: false });

  return (
    <Sheet label="Like and review" onClose={onClose}>
      {(close) => (
        <>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-section font-medium">{title}</h2>
            <Button variant="quiet" type="button" onClick={close}>
              Close
            </Button>
          </div>

          <Button
            variant="quiet"
            type="button"
            aria-pressed={liked}
            onClick={onLike}
            className="mt-4 w-full aria-pressed:border-accent aria-pressed:text-accent"
          >
            {liked ? "Liked" : "Like this book"}
          </Button>

          <form
            className="mt-6"
            onSubmit={(event) => {
              event.preventDefault();
              if (!text.trim() || !rating)
                return setStatus({
                  message: "Choose a rating and write a few words.",
                  failed: true,
                });
              const saved = onReview({ rating, text: text.trim() });
              setStatus({
                message: saved
                  ? "Your review is saved."
                  : "Your review could not be saved. Free some browser storage and try again.",
                failed: !saved,
              });
            }}
          >
            <fieldset>
              <legend className="text-sm font-medium">Rating out of 5</legend>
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
              Your review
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
              {review ? "Update review" : "Save review"}
            </Button>
            {review && (
              <button
                type="button"
                onClick={() => {
                  if (!onReview(null)) return;
                  setText("");
                  setRating(0);
                  setStatus({ message: "Review deleted.", failed: false });
                }}
                className="mt-2 min-h-12 w-full cursor-pointer text-sm font-medium text-danger"
              >
                Delete review
              </button>
            )}
          </form>
        </>
      )}
    </Sheet>
  );
}
