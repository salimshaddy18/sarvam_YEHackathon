import { longestPrivateText } from "../books/shared";
import { splitText } from "../books/split";
import { readOdt } from "./odt";
import {
  lettersLost,
  pagesToText,
  repairTamil,
  tidy,
  withoutTitlePage,
} from "./pages";
import { readPdf } from "./pdf";

/** What can go wrong: the name of a message under addBook.errors. */
export type FileProblem = "kind" | "big" | "locked" | "file" | "long";
export class FileError extends Error {
  constructor(readonly problem: FileProblem) {
    super(problem);
  }
}

/** The words cannot be read from the file, only from pictures of its pages. */
export class OnlyPictures extends Error {
  constructor(readonly pages: number) {
    super("pictures");
  }
}

export type ReadBook = {
  text: string;
  /** The first pages with the title page, which often names the author. */
  front: string;
  /** Whether the file itself showed where chapters start. */
  marked: boolean;
  /** What the file says about itself, which is often wrong or empty. */
  title: string;
  author: string;
};

/** Programs often fill in "Microsoft Word - book2.docx" or "Unknown". */
const isName = (text: string) =>
  !/\.\w{2,5}$|^(untitled|unknown|microsoft|user|admin)\b/i.test(text.trim());

const largestFile = 80 * 1024 * 1024;

export async function readBookFile(
  file: File,
  onProgress: (done: number) => void,
): Promise<ReadBook> {
  if (file.size > largestFile) throw new FileError("big");
  const kind = /\.(pdf|odt|txt)$/i.exec(file.name)?.[1].toLowerCase();
  if (!kind) throw new FileError("kind");
  let book: Omit<ReadBook, "front">;
  let front = "";
  try {
    if (kind === "pdf") {
      const { pages, bookmarks, title, author } = await readPdf(
        file,
        onProgress,
      );
      const letters = pages.flat().reduce((n, { text }) => n + text.length, 0);
      // Photos of pages have no letters in them.
      if (letters < 40 * Math.max(pages.length, 5))
        throw new OnlyPictures(pages.length);
      // With the title page as printed, before it is tidied away.
      front = repairTamil(
        tidy(
          pages
            .slice(0, 12)
            .map((page) => page.map((line) => line.text).join("\n"))
            .join("\n\n"),
        ),
      );
      const { text, found } = pagesToText(pages, bookmarks);
      if (lettersLost(text)) throw new OnlyPictures(pages.length);
      book = {
        text: repairTamil(text),
        marked: found !== "none",
        title: isName(title) ? title : "",
        author: isName(author) ? author : "",
      };
    } else if (kind === "odt") {
      book = { ...(await readOdt(file)), title: "", author: "" };
      book.text = tidy(book.text);
    } else {
      const read = new TextDecoder("utf-8", { fatal: true });
      book = {
        text: tidy(
          read.decode(await file.arrayBuffer()).replace(/\r\n?/g, "\n"),
        ),
        marked: false,
        title: "",
        author: "",
      };
    }
  } catch (error) {
    if (error instanceof FileError || error instanceof OnlyPictures)
      throw error;
    throw new FileError(
      (error as Error)?.name === "PasswordException" ? "locked" : "file",
    );
  }
  if (!book.text) throw new FileError("file");
  if (book.text.length > longestPrivateText) throw new FileError("long");
  if (!book.marked) book.marked = splitText(book.text, "–").chapters.length > 2;
  return {
    ...book,
    front: (front || book.text).slice(0, 6000),
    text: withoutTitlePage(book.text),
  };
}
