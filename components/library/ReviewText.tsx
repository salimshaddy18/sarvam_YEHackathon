"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ask } from "@/components/reading/sarvam-client";
import type { Review } from "@/lib/books/feedback";
import type { Translation } from "@/lib/books/translations";
import { useI18n } from "@/lib/i18n/client";
import { isLanguage } from "@/lib/i18n/languages";
import { speak, useVoice } from "./useVoice";

// Asked once while the app is open, however often the review is drawn.
const asked = new Map<string, Promise<Translation>>();

function translationOf(review: Review, language: string) {
  const id = [language, review.book, review.by.id, review.text].join("|");
  let answer = asked.get(id);
  if (!answer) {
    answer = ask<Translation>("/api/reviews/translate", {
      book: review.book,
      by: review.by.id,
      language,
    });
    asked.set(id, answer);
    answer.catch(() => asked.delete(id));
  }
  return answer;
}

const link =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-accent";

/**
 * The words of a review in the app's language, with a voice to read them. Give
 * it a new key when the language or the review changes.
 */
export function ReviewText({ review }: { review: Review }) {
  const { language, messages } = useI18n();
  const t = messages.author;
  const [fetched, setFetched] = useState<Translation>();
  const [failed, setFailed] = useState(false);
  const [original, setOriginal] = useState(false);
  const voice = useVoice();

  // You know what your own review says.
  const mine = review.by.id === "me";
  const translation = review.translation ?? fetched;
  const from = review.language ?? translation?.from;
  const missing = !mine && !translation && review.language !== language;

  useEffect(() => {
    if (!missing || failed) return;
    let gone = false;
    translationOf(review, language).then(
      (answer) => {
        if (!gone) setFetched(answer);
      },
      () => {
        if (!gone) setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [missing, failed, review, language]);

  const translated = Boolean(translation && from !== language);
  const showing = translated && !original && translation;
  const text = showing ? showing.text : review.text;
  const spoken = showing ? language : from;

  return (
    <>
      <p
        lang={spoken}
        className="mt-2 font-serif text-[18px] leading-7 break-words whitespace-pre-line"
      >
        {text}
      </p>
      <div className="flex flex-wrap items-center gap-x-6">
        {isLanguage(spoken) && (
          <button
            type="button"
            aria-label={`${voice.state === "idle" ? t.hear : messages.marks.stopListening}, ${review.by.name}`}
            onClick={() =>
              voice.toggle(`${spoken} ${text}`, speak(text, spoken))
            }
            className={link}
          >
            {voice.state === "idle" ? (
              <Volume2 aria-hidden size={20} strokeWidth={1.5} />
            ) : (
              <Square aria-hidden size={20} strokeWidth={1.5} />
            )}
            {voice.state === "idle"
              ? t.hear
              : voice.state === "loading"
                ? messages.marks.preparingVoice
                : messages.marks.stopListening}
          </button>
        )}
        {translated && (
          <button
            type="button"
            onClick={() => {
              voice.stop();
              setOriginal(!original);
            }}
            className={link}
          >
            {original ? t.showTranslation : t.showOriginal}
          </button>
        )}
        {missing && failed && (
          <button
            type="button"
            onClick={() => setFailed(false)}
            className={link}
          >
            {messages.marks.translate}
          </button>
        )}
        <p role="status" className="text-sm text-muted">
          {missing &&
            (failed
              ? messages.marks.translationFailed
              : messages.marks.translating)}
          {voice.failed && t.hearFailed}
        </p>
      </div>
    </>
  );
}
