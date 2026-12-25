"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Comment } from "./sample-book";

type Props = {
  quote: string;
  highlighted: boolean;
  comments: Comment[];
  onHighlight: () => void;
  onComment: (text: string) => boolean;
  onDelete: (id: string) => void;
  onClose: () => void;
};

/** The sheet that opens when a line is tapped. */
export function LineSheet({
  quote,
  highlighted,
  comments,
  onHighlight,
  onComment,
  onDelete,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="This line"
      onClose={onClose}
      onClick={(event) => {
        // A tap on the dimmed area outside the sheet closes it.
        if (event.target === dialog.current) dialog.current.close();
      }}
      className="rise mx-auto mt-auto mb-0 max-h-[80dvh] w-full max-w-[640px] rounded-t-sheet bg-surface text-ink shadow-lg backdrop:bg-ink/30"
    >
      <div className="p-6">
        <blockquote className="border-l-2 border-line pl-4 font-serif text-muted">
          {quote}
        </blockquote>

        <div className="mt-4 flex gap-2">
          <Button variant="quiet" type="button" onClick={onHighlight}>
            {highlighted ? "Remove highlight" : "Highlight"}
          </Button>
          <Button
            variant="quiet"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Close
          </Button>
        </div>

        {comments.length === 0 ? (
          <p className="mt-6 text-muted">No comments on this line yet.</p>
        ) : (
          <ul className="mt-6 divide-y divide-line">
            {comments.map((comment) => (
              <li key={comment.id} className="flex items-start gap-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{comment.name}</p>
                  <p className="break-words">{comment.text}</p>
                </div>
                {comment.name === "You" && (
                  <button
                    type="button"
                    onClick={() => onDelete(comment.id)}
                    className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
                  >
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            const text = draft.trim();
            if (!text) return setError("Write something first.");
            if (!onComment(text))
              return setError(
                "Your comment could not be saved. Free some browser storage and try again.",
              );
            setDraft("");
            setError("");
          }}
        >
          <label htmlFor="comment" className="text-sm font-medium">
            Your comment
          </label>
          <textarea
            id="comment"
            rows={2}
            maxLength={500}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-describedby="comment-note"
            className="mt-1 w-full rounded-control border border-muted bg-surface px-4 py-2"
          />
          <p id="comment-note" role="status" className="text-sm text-danger">
            {error}
          </p>
          <Button className="mt-2 w-full">Add comment</Button>
        </form>
      </div>
    </dialog>
  );
}
