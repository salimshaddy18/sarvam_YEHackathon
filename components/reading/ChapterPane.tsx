import { memo } from "react";
import type { BookText, ChapterText } from "@/lib/books/text";
import type { Language } from "@/lib/i18n/languages";
import styles from "./reader.module.css";
import { sentences } from "./speech";

export type LineMarks = {
  highlights: Set<string>;
  commented: Set<string>;
  /** The lines highlighted just now, so only they sweep in. */
  fresh: string[];
  /** The line they pressed and held, while its menu is open. */
  held: string | null;
};

/**
 * A paragraph as separate lines that can be highlighted and commented on. The
 * marks must never change how much room the text takes, or pages would move.
 */
function lines(number: number, text: string, marks: LineMarks) {
  return sentences(text).map((sentence, index) => {
    const key = `${number}.${index}`;
    const highlighted = marks.highlights.has(key);
    return (
      <span
        key={key}
        data-line={key}
        className={[
          highlighted ? styles.highlight : "",
          marks.fresh.includes(key) ? styles.sweep : "",
          marks.held === key ? styles.held : "",
          marks.commented.has(key) ? styles.commented : "",
        ].join(" ")}
      >
        {sentence}
      </span>
    );
  });
}

/**
 * One chapter, poured into columns the size of a page. Columns that do not fit
 * run off to the right, and the reader slides along them.
 */
export const ChapterPane = memo(function ChapterPane({
  chapter,
  info,
  language,
  marks,
}: {
  chapter: ChapterText;
  info: BookText["chapters"][number];
  /** The language the book is written in. */
  language: Language;
  marks: LineMarks;
}) {
  const [label, ...name] = info.title.split(" · ");
  const firstText = chapter.paragraphs.findIndex(
    (paragraph) => typeof paragraph === "string",
  );

  return (
    <div className="book-columns" lang={language}>
      <header className="mb-8 break-inside-avoid pt-8 text-center lg:pt-12">
        {info.part && <p className="mb-4 text-sm text-muted">{info.part}</p>}
        {name.length > 0 && (
          <p className="font-sans text-sm text-muted">{label}</p>
        )}
        <h2 className="mt-2 font-serif text-title font-medium text-balance">
          {name.length > 0 ? name.join(" · ") : label}
        </h2>
        <div
          aria-hidden
          className="mx-auto mt-4 w-12 border-t-[3px] border-double border-muted"
        />
      </header>
      {chapter.paragraphs.map((paragraph, index) => {
        const number = chapter.start + index;
        if (typeof paragraph !== "string")
          return (
            <h3 key={number} data-n={number} className="book-heading">
              {paragraph.heading}
            </h3>
          );
        const verse = paragraph.includes("\n");
        return (
          <p
            key={number}
            data-n={number}
            className={`${verse ? "book-verse" : "book-paragraph"} ${index === firstText && !verse && /^\w/.test(paragraph) ? "book-opening" : ""}`}
          >
            {verse
              ? paragraph.split("\n").map((line, at) => (
                  // A line of verse is one line to mark.
                  <span
                    key={at}
                    data-line={`${number}.${at}`}
                    className={[
                      marks.highlights.has(`${number}.${at}`)
                        ? styles.highlight
                        : "",
                      marks.commented.has(`${number}.${at}`)
                        ? styles.commented
                        : "",
                      marks.held === `${number}.${at}` ? styles.held : "",
                    ].join(" ")}
                  >
                    {line}{" "}
                  </span>
                ))
              : lines(number, paragraph, marks)}
          </p>
        );
      })}
    </div>
  );
});
