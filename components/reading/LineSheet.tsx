"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, buttonStyle } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useI18n } from "@/lib/i18n/client";
import { languageOptions, type Language } from "@/lib/i18n/languages";
import type { Comment } from "./storage";
import { useTranslation } from "./useTranslation";

type Props = {
  quote: string;
  /** Everything there is to do with it, only commenting, or only speaking. */
  kind: "line" | "comment" | "voice";
  bookLanguage: Language;
  highlighted: boolean;
  /** Someone left a voice note here, so those come first. */
  spoken: boolean;
  comments: Comment[];
  onHighlight: () => void;
  onComment: (text: string) => boolean;
  onDelete: (id: string) => void;
  /** Voice notes, the other way to comment. */
  children: ReactNode;
};

/** What you can do with a line of the book, or with a few. */
export function LineSheet({
  quote,
  kind,
  bookLanguage,
  highlighted,
  spoken,
  comments,
  onHighlight,
  onComment,
  onDelete,
  children,
}: Props) {
  const full = kind === "line";
  const { language: appLanguage, messages } = useI18n();
  const t = messages.marks;
  // Decided once: moving them later would cut off a recording.
  const [voiceFirst] = useState(spoken && kind !== "voice");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  // Someone who chose to comment can start typing, once the panel is open.
  useEffect(() => {
    if (kind !== "comment") return;
    const frame = requestAnimationFrame(() => box.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [kind]);
  // Never offer the book's own language first. English readers most likely want Hindi.
  const [language, setLanguage] = useState<Language>(
    appLanguage !== bookLanguage
      ? appLanguage
      : bookLanguage === "en"
        ? "hi"
        : "en",
  );
  const translation = useTranslation();

  return (
    <>
      <blockquote
        lang={bookLanguage}
        className="line-clamp-6 border-l-2 border-line pl-4 font-serif text-muted"
      >
        {quote}
      </blockquote>
      {translation.done[quote] && (
        <p lang={language} className="rise mt-2 pl-4">
          {translation.done[quote]}
        </p>
      )}

      {voiceFirst && children}

      {full && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <Select
              label={t.translateInto}
              value={language}
              options={languageOptions}
              onChange={(next) => setLanguage(next as Language)}
              className="min-h-12 flex-1"
            />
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
              {translation.busy ? t.translating : t.translate}
            </Button>
          </div>
          <p role="status" className="text-sm text-danger">
            {translation.problem && t[translation.problem]}
          </p>
          <button
            type="button"
            onClick={onHighlight}
            className={`mt-2 w-full ${buttonStyle("quiet")}`}
          >
            {highlighted ? t.removeHighlight : t.highlight}
          </button>
        </>
      )}

      {kind === "voice" ? null : comments.length === 0 ? (
        <p className="mt-6 text-muted">{t.noComments}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line">
          {comments.map((comment) => (
            <li key={comment.id} className="rise flex items-start gap-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {comment.by?.name ?? t.you}
                </p>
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
              {!comment.by && (
                <ConfirmButton
                  label={t.delete}
                  text={t.deleteAsk}
                  keep={t.keep}
                  onYes={() => onDelete(comment.id)}
                  className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        hidden={kind === "voice"}
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) return setError(t.writeFirst);
          if (!onComment(text)) return setError(t.notSaved);
          setDraft("");
          setError("");
        }}
      >
        <label htmlFor="comment" className="text-sm font-medium">
          {t.yourComment}
        </label>
        <textarea
          ref={box}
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
        <Button className="mt-2 w-full">{t.addComment}</Button>
      </form>

      {!voiceFirst && children}
    </>
  );
}
