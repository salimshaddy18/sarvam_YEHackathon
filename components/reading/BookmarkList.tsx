"use client";

import { buttonStyle } from "@/components/ui/Button";
import type { BookText } from "@/lib/books/text";
import { useI18n } from "@/lib/i18n/client";
import type { Language } from "@/lib/i18n/languages";
import type { PageMark } from "./storage";

/** The first words of the bookmarked page, never starting inside a word. */
function wordsAt(text: string, letter: number) {
  const inside = letter > 0 && /\S/.test(text[letter - 1] ?? " ");
  const from = text.slice(letter, letter + 120);
  return (inside ? from.replace(/^\S+\s+/, "") : from).trim();
}

/** Every page they have bookmarked in this book, in reading order. */
export function BookmarkList({
  marks,
  marked,
  chapters,
  paragraphs,
  language,
  onToggle,
  onOpen,
  onDelete,
}: {
  marks: PageMark[];
  /** The page behind this panel has a bookmark. */
  marked: boolean;
  chapters: BookText["chapters"];
  /** Missing until the whole book has loaded. */
  paragraphs?: BookText["paragraphs"];
  /** The language the book is written in. */
  language: Language;
  onToggle: () => void;
  onOpen: (mark: PageMark) => void;
  onDelete: (id: string) => void;
}) {
  const t = useI18n().messages.marks;
  const sorted = [...marks].sort(
    (a, b) => a.paragraph - b.paragraph || a.letter - b.letter,
  );

  return (
    <section className="mt-8">
      <h3 className="font-serif text-section font-medium">{t.bookmarks}</h3>
      {sorted.length === 0 ? (
        <p className="mt-2 text-muted">{t.noBookmarks}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {sorted.map((mark) => {
            const text = paragraphs?.[mark.paragraph];
            const chapter = chapters.findLast(
              ({ start }) => start <= mark.paragraph,
            );
            return (
              <li key={mark.id} className="rise flex items-start gap-4 py-2">
                <button
                  type="button"
                  onClick={() => onOpen(mark)}
                  className="min-h-12 min-w-0 flex-1 cursor-pointer text-left"
                >
                  <span
                    lang={language}
                    className="block truncate text-sm font-medium text-accent"
                  >
                    {chapter?.title}
                  </span>
                  {text && (
                    <span
                      lang={language}
                      className="line-clamp-2 font-serif break-words"
                    >
                      {typeof text === "string"
                        ? wordsAt(text, mark.letter)
                        : text.heading}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(mark.id)}
                  className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
                >
                  {t.delete}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={onToggle}
        className={`mt-4 w-full ${buttonStyle("quiet")}`}
      >
        {marked ? t.removeBookmark : t.bookmarkPage}
      </button>
    </section>
  );
}
