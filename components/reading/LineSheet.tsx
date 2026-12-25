"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { languages } from "./languages";
import type { Comment } from "./sample-book";
import { Sheet } from "./Sheet";
import { useTranslation } from "./useTranslation";

type Props = {
  quote: string;
  highlighted: boolean;
  comments: Comment[];
  onHighlight: () => void;
  onComment: (text: string) => boolean;
  onDelete: (id: string) => void;
  onClose: () => void;
  /** Voice notes for this line. */
  children: ReactNode;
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
  children,
}: Props) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [language, setLanguage] = useState<string>(languages[0].code);
  const translation = useTranslation();

  return (
    <Sheet label="This line" onClose={onClose}>
      {(close) => (
      <>
        <blockquote className="border-l-2 border-line pl-4 font-serif text-muted">
          {quote}
        </blockquote>
        {translation.done[quote] && (
          <p lang={language} className="rise mt-2 pl-4">
            {translation.done[quote]}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <select
            aria-label="Translate into"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="min-h-12 flex-1 cursor-pointer rounded-control border border-muted bg-surface px-4"
          >
            {languages.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          <Button
            variant="quiet"
            type="button"
            disabled={translation.busy}
            onClick={() =>
              translation.translate(
                [quote, ...comments.map((comment) => comment.text)],
                language,
              )
            }
          >
            {translation.busy ? "Translating…" : "Translate"}
          </Button>
        </div>
        <p role="status" className="text-sm text-danger">
          {translation.problem}
        </p>

        <div className="mt-4 flex gap-2">
          <Button variant="quiet" type="button" onClick={onHighlight}>
            {highlighted ? "Remove highlight" : "Highlight"}
          </Button>
          <Button variant="quiet" type="button" onClick={close}>
            Close
          </Button>
        </div>

        {children}

        {comments.length === 0 ? (
          <p className="mt-6 text-muted">No comments on this line yet.</p>
        ) : (
          <ul className="mt-6 divide-y divide-line">
            {comments.map((comment) => (
              <li key={comment.id} className="rise flex items-start gap-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{comment.name}</p>
                  <p className="break-words">{comment.text}</p>
                  {translation.done[comment.text] && (
                    <p
                      lang={language}
                      className="rise mt-1 break-words text-muted"
                    >
                      {translation.done[comment.text]}
                    </p>
                  )}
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
      </>
      )}
    </Sheet>
  );
}
