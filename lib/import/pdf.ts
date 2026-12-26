import type {
  PDFDocumentLoadingTask,
  TextItem,
} from "pdfjs-dist/types/src/display/api";
import type { Bookmark, Line } from "./pages";

const partStart = /^(part|book|volume|भाग|खंड|பாகம்|பகுதி)\s/iu;

/** Reads a PDF in the browser. The file never leaves the device. */
export async function readPdf(
  file: File,
  onProgress: (done: number) => void,
): Promise<{
  pages: Line[][];
  bookmarks: Bookmark[];
  title: string;
  author: string;
}> {
  // Large, so only people who add a book download it.
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerPort ??= new Worker(
    new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url),
    { type: "module" },
  );
  return readDocument(
    pdf.getDocument({ data: await file.arrayBuffer() }),
    onProgress,
  );
}

export async function readDocument(
  task: PDFDocumentLoadingTask,
  onProgress: (done: number) => void,
) {
  try {
    const book = await task.promise;
    const pages: Line[][] = [];
    for (let number = 1; number <= book.numPages; number += 1) {
      const page = await book.getPage(number);
      const { height } = page.getViewport({ scale: 1 });
      const { items } = await page.getTextContent();
      pages.push(
        toLines(
          items.filter((item): item is TextItem => "str" in item),
          height,
        ),
      );
      page.cleanup();
      onProgress(number / book.numPages);
    }

    const bookmarks: Bookmark[] = [];
    const outline = (await book.getOutline()) ?? [];
    // Chapters may stand one level down, under a title or under "Part One".
    const parted =
      outline.length < 3 || outline.some(({ title }) => partStart.test(title));
    const wanted = parted
      ? outline.flatMap((entry) => [entry, ...entry.items])
      : outline;
    for (const { title, dest } of wanted) {
      try {
        const place =
          typeof dest === "string" ? await book.getDestination(dest) : dest;
        const target = place?.[0];
        if (target !== undefined)
          bookmarks.push({
            title,
            page:
              typeof target === "number"
                ? target
                : await book.getPageIndex(target),
          });
      } catch {
        // A bookmark that points nowhere.
      }
    }
    const info = (await book.getMetadata().catch(() => null))?.info as
      { Title?: string; Author?: string } | undefined;
    return {
      pages,
      bookmarks,
      title: info?.Title ?? "",
      author: info?.Author ?? "",
    };
  } finally {
    await task.destroy();
  }
}

/** Puts the pieces of each line back together. */
function toLines(items: TextItem[], height: number): Line[] {
  const lines: (Line & { base: number })[] = [];
  for (const { str, transform, width } of items) {
    if (!str.trim()) {
      const line = lines.at(-1);
      if (str && line && !line.text.endsWith(" ")) line.text += " ";
      continue;
    }
    const size = Math.hypot(transform[2], transform[3]);
    const [x, base] = [transform[4], transform[5]];
    const line = lines.at(-1);
    const same =
      line &&
      Math.abs(line.base - base) < Math.max(line.size, size) * 0.5 &&
      x >= line.right - size * 2;
    if (same) {
      const apart = x - line.right > size * 0.18 && !line.text.endsWith(" ");
      line.text += (apart ? " " : "") + str;
      line.right = x + width;
      // A large first letter must not make its whole line look large.
      if (str.length > 3) line.size = size;
    } else
      lines.push({
        text: str,
        x,
        y: height - base,
        base,
        right: x + width,
        size,
      });
  }
  return lines
    .map(({ text, x, y, right, size }) => ({
      text: text.trim(),
      x,
      y,
      right,
      size,
    }))
    .filter(({ text }) => text);
}
