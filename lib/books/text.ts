import "server-only";
import { cache } from "react";
import { getSupabase } from "@/lib/supabase/server";
import { isOwnBook } from "./shared";
import sizes from "./sizes.json";
import { splitText } from "./split";

/** A heading inside a chapter, or a paragraph. Verse keeps its line breaks. */
export type Paragraph = string | { heading: string };

export type BookText = {
  /** `start` is the number of the chapter's first paragraph. */
  chapters: { title: string; start: number; part?: string }[];
  /** The first paragraph of each page. Page 1 is `pages[0]`. */
  pages: number[];
  paragraphs: Paragraph[];
};

/** The whole book, or null if we do not have it. Large, so server only. */
export const getBookText = cache(
  async (slug: string): Promise<BookText | null> => {
    if (isOwnBook(slug)) {
      const supabase = await getSupabase();
      const { data } = (await supabase
        ?.from("author_books")
        .select("title, author_book_texts(text)")
        .eq("slug", slug)
        .maybeSingle()) ?? { data: null };
      if (!data?.author_book_texts) return null;
      const { chapters, pages, paragraphs } = splitText(
        data.author_book_texts.text,
        data.title,
      );
      return pages.length > 0 ? { chapters, pages, paragraphs } : null;
    }
    if (!Object.hasOwn(sizes, slug)) return null;
    return (await import(`@/content/books/${slug}.json`)).default;
  },
);

/**
 * One page, counting from 1. `first` is the number of its first paragraph:
 * save comments and highlights with that number, never with a page number.
 */
export function getPage(book: BookText, page: number) {
  const first = book.pages[page - 1];
  if (first === undefined) return null;
  return {
    first,
    chapter: book.chapters.findLast((chapter) => chapter.start <= first),
    paragraphs: book.paragraphs.slice(first, book.pages[page]),
  };
}

export type ChapterText = {
  index: number;
  /** The number of the first paragraph. */
  start: number;
  paragraphs: Paragraph[];
};

export function getChapter(book: BookText, index: number): ChapterText | null {
  const chapter = book.chapters[index];
  if (!chapter) return null;
  const end = book.chapters[index + 1]?.start;
  return {
    index,
    start: chapter.start,
    paragraphs: book.paragraphs.slice(chapter.start, end),
  };
}
