import { memo } from "react";
import type { BookText, ChapterText } from "@/lib/books/text";

/**
 * One chapter, poured into columns the size of a page. Columns that do not fit
 * run off to the right, and the reader slides along them.
 */
export const ChapterPane = memo(function ChapterPane({
  chapter,
  info,
}: {
  chapter: ChapterText;
  info: BookText["chapters"][number];
}) {
  const [label, ...name] = info.title.split(" · ");
  const firstText = chapter.paragraphs.findIndex(
    (paragraph) => typeof paragraph === "string",
  );

  return (
    <div className="book-columns" lang="en">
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
              ? paragraph
                  .split("\n")
                  .map((line, at) => <span key={at}>{line} </span>)
              : paragraph}
          </p>
        );
      })}
    </div>
  );
});
