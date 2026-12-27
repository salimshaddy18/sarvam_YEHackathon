import { chapterStart } from "../books/split";
import { numberOf } from "./chapters";

// Turns the loose lines of a PDF back into paragraphs and chapters. The result
// is plain text the way `splitText` reads it: an empty line between paragraphs,
// and "# " in front of each chapter.

/** One line of print. `y` counts down from the top of the page. */
export type Line = {
  text: string;
  x: number;
  y: number;
  right: number;
  size: number;
};
/** A bookmark that came with the file. `page` counts from 0. */
export type Bookmark = { title: string; page: number };

/** How the chapters were found. "none": the file does not mark them. */
export type Found = "bookmarks" | "headings" | "none";

const plain = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "");

const middle = (numbers: number[], part = 0.5) =>
  numbers.toSorted((a, b) => a - b)[Math.floor(numbers.length * part)] ?? 0;

/** The value most letters have. */
function mostCommon(entries: [value: number, weight: number][]) {
  const totals = new Map<number, number>();
  for (const [value, weight] of entries)
    totals.set(value, (totals.get(value) ?? 0) + weight);
  return [...totals].reduce(
    (best, next) => (next[1] > best[1] ? next : best),
    [0, 0],
  )[0];
}

const pageNumber =
  /^[\s\-–—|.[\]()]*(\d{1,4}|[०-९]{1,4}|[௦-௯]{1,4}|[ivxlc]{1,7})[\s\-–—|.[\]()]*$/i;
/** "Chapter 3", with the name of the chapter on the next line. */
const onlyNumber = /^\S+\s+[\p{L}\p{N}-]+$/u;
export const endsSentence = /[.!?।…:;]["'”’»)\]]*$/;

/** Takes out page numbers and the title that repeats on top of every page. */
function withoutEdges(pages: Line[][]) {
  const key = (text: string) => plain(text.replace(/[\d०-९௦-௯]+/g, ""));
  const edges = (lines: Line[]) =>
    new Set([...lines.slice(0, 2), ...lines.slice(-2)]);
  const seen = new Map<string, number>();
  for (const lines of pages)
    for (const name of new Set([...edges(lines)].map(({ text }) => key(text))))
      if (name) seen.set(name, (seen.get(name) ?? 0) + 1);
  const often = Math.max(3, pages.length * 0.04);

  // Page numbers go up with the pages. A "3" that does not is a chapter.
  const ahead = (line: Line, page: number) =>
    (numberOf(line.text.replace(/^[^\p{L}\p{N}]+/u, "")) ?? 0) - page;
  const steps = new Map<number, number>();
  pages.forEach((lines, page) => {
    for (const line of new Set([lines[0], lines.at(-1)]))
      if (line && pageNumber.test(line.text)) {
        const step = ahead(line, page);
        steps.set(step, (steps.get(step) ?? 0) + 1);
      }
  });

  return pages.map((lines, page) => {
    const edge = edges(lines);
    return lines.filter((line, index) => {
      if (!edge.has(line)) return true;
      const outermost = index === 0 || index === lines.length - 1;
      if (outermost && pageNumber.test(line.text))
        return pages.length > 3 && steps.get(ahead(line, page)) === 1;
      const name = key(line.text);
      return !(
        name &&
        // A title is short. A line of the story that comes back is not one.
        line.text.split(/\s+/).length <= 9 &&
        (seen.get(name) ?? 0) >= often &&
        !chapterStart.test(line.text)
      );
    });
  });
}

/** A list of chapters with page numbers is not something to read. */
const isContents = (lines: Line[]) =>
  lines.length >= 5 &&
  lines.filter(({ text }) => /\S.*[\s.·…]\d{1,4}$/.test(text)).length >
    lines.length * 0.5;

export const joinLines = (before: string, next: string) =>
  /\p{L}[-\u00ad\u2010]$/u.test(before) && /^\p{Ll}/u.test(next)
    ? before.slice(0, -1) + next
    : `${before} ${next}`;

export function pagesToText(
  input: Line[][],
  bookmarks: Bookmark[] = [],
): { text: string; found: Found } {
  const contents = new Set<number>();
  const pages = withoutEdges(input);
  // Contents stand at the front. Anywhere else it may be an index or a table.
  pages.slice(0, 30).forEach((lines, index) => {
    if (isContents(lines)) contents.add(index);
  });
  const lines = pages.flat();
  const body = mostCommon(
    lines.map(({ size, text }) => [Math.round(size * 2) / 2, text.length]),
  );
  // Between lines of one paragraph. In dialogue, most gaps are wider than that.
  const spacing = middle(
    pages.flatMap((page) =>
      page.slice(1).flatMap((line, i) => {
        const gap = line.y - page[i].y;
        return gap > 0 && gap < body * 3 ? [gap] : [];
      }),
    ),
    0.25,
  );

  const marks = new Map<number, string[]>();
  for (const { title, page } of bookmarks)
    if (title.trim() && !contents.has(page))
      marks.set(page, [...(marks.get(page) ?? []), title.trim()]);
  const marked = marks.size >= 2;

  // Without bookmarks: "Chapter 3" lines, or else lines in larger print.
  const short = (line: Line) => line.text.length <= 80;
  const reading = pages.map((page, i) => (contents.has(i) ? [] : page));
  const named = reading
    .flat()
    .filter((line) => short(line) && chapterStart.test(line.text)).length;
  const large = (line: Line) =>
    line.size >= body * 1.15 && short(line) && /\p{L}/u.test(line.text);
  const byName = !marked && named >= 2;
  // A "Preface" in the same print as "Chapter 3" is a chapter too.
  const headingSize = middle(
    reading
      .flat()
      .filter((line) => short(line) && chapterStart.test(line.text))
      .map(({ size }) => size),
  );
  const bySize =
    !marked &&
    !byName &&
    reading.filter((page) => page.slice(0, 4).some(large)).length >= 3;

  const blocks: string[] = [];
  let open = "";
  let last: Line | null = null;
  const close = () => {
    if (open.trim()) blocks.push(open.trim());
    open = "";
  };
  const heading = (title: string) => {
    close();
    blocks.push(`# ${title.replace(/\s+/g, " ").slice(0, 78)}`);
    last = null;
  };

  reading.forEach((page, number) => {
    if (page.length === 0) return;
    const left = mostCommon(
      page.map(({ x, text }) => [Math.round(x), text.length]),
    );
    const right = Math.max(...page.map((line) => line.right));
    const width = Math.max(1, right - left);
    let from = 0;

    if (marked) {
      for (const title of marks.get(number) ?? []) {
        // Text above the heading still belongs to the chapter before.
        const wanted = plain(title);
        const at = page.findIndex(
          (line, i) =>
            i >= from &&
            plain(line.text).length > 2 &&
            (wanted.startsWith(plain(line.text)) ||
              plain(line.text) === wanted),
        );
        for (; from < at; from += 1) add(page[from], from);
        // The printed heading says the same, sometimes over two or three lines.
        let rest = wanted;
        const printed: string[] = [];
        while (
          at >= 0 &&
          from < page.length &&
          rest &&
          rest.startsWith(plain(page[from].text))
        ) {
          rest = rest.slice(plain(page[from].text).length);
          printed.push(page[from].text);
          from += 1;
        }
        // Bookmarks can lose the spaces between words. Print does not.
        heading(rest || printed.length === 0 ? title : printed.join(" "));
      }
    }
    for (; from < page.length; from += 1) {
      const line = page[from];
      const starts =
        (byName && short(line) && chapterStart.test(line.text)) ||
        (byName &&
          from < 2 &&
          large(line) &&
          Math.abs(line.size - headingSize) < 0.5) ||
        (bySize && from < 4 && large(line));
      if (!starts) {
        add(line, from);
        continue;
      }
      // "Chapter 3" often has its title on the next line.
      let title = line.text.replace(/^#+\s*/, "");
      while (
        from + 1 < page.length &&
        large(page[from + 1]) &&
        !chapterStart.test(page[from + 1].text) &&
        title.length + page[from + 1].text.length < 76
      ) {
        from += 1;
        title += `${onlyNumber.test(title) ? ":" : ""} ${page[from].text}`;
      }
      heading(title);
    }

    function add(line: Line, index: number) {
      const before = index > 0 ? page[index - 1] : null;
      const indented = line.x > left + body * 0.7 && line.x < left + width / 3;
      const gap = before ? line.y - before.y : 0;
      const ended =
        last !== null &&
        endsSentence.test(last.text) &&
        last.right < right - width * 0.12;
      const sized = last && Math.abs(last.size - line.size) > body * 0.12;
      const fresh =
        !last ||
        sized ||
        ended ||
        (before ? gap > spacing * 1.4 : false) ||
        (indented && last.x <= left + body * 0.5) ||
        (indented && last.right < right - width * 0.25) ||
        (indented && endsSentence.test(last.text));
      if (fresh) close();
      open = open ? joinLines(open, line.text) : line.text;
      last = line;
    }
  });
  close();

  return {
    text: tidy(blocks.join("\n\n")),
    found: marked ? "bookmarks" : byName || bySize ? "headings" : "none",
  };
}

/**
 * Tamil PDFs often keep letters in the order they are drawn, with the signs
 * ெ ே ை before their consonant. A sign after another sign gives that away. If
 * one is drawn that way, they all are.
 */
export function repairTamil(text: string) {
  const misplaced = /(^|[^\u0b95-\u0bb9])[\u0bc6-\u0bc8](?=[\u0b95-\u0bb9])/gu;
  const signs = text.match(/[\u0bc6-\u0bc8]/gu)?.length ?? 0;
  if ((text.match(misplaced)?.length ?? 0) < signs * 0.1) return text;
  return text
    .replace(/([\u0bc6-\u0bc8])([\u0b95-\u0bb9])/gu, "$2$1")
    .normalize("NFC");
}

/** Hindi and Marathi PDFs can lose letters, which leaves signs on their own. */
export function lettersLost(text: string) {
  const words = text.match(/[\u0900-\u097f]+/gu) ?? [];
  const broken = words.filter((word) =>
    /^[\u0900-\u0903\u093a-\u094f]|[\u093e-\u094c]{2}|\u094d[\u093e-\u094c]/u.test(
      word,
    ),
  ).length;
  return words.length > 50 && broken > words.length * 0.005;
}

/**
 * Leaves out a title page before the first chapter. Its words are already on
 * the cover.
 */
export function withoutTitlePage(text: string) {
  let rest = text;
  for (;;) {
    const next = rest.indexOf("\n\n# ", 1);
    if (next < 0 || rest.slice(0, next).split(/\s+/).length > 60) return rest;
    // The last chapter always stays. Before it, only a title may go.
    if (
      rest.indexOf("\n\n# ", next + 1) < 0 &&
      (rest.startsWith("# ") ||
        /[.!?।…]["'”’»)\]]*(\s|$)/.test(rest.slice(0, next)))
    )
      return rest;
    rest = rest.slice(next + 2);
    if (chapterStart.test(rest.replace(/^#+\s*/, ""))) return rest;
  }
}

/** Removes what a database or a voice cannot handle. */
export const tidy = (text: string) =>
  text
    .replace(/[\ufb00-\ufb06]/g, (joined) => joined.normalize("NFKC"))
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd\u00ad\ufeff]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .normalize("NFC")
    .trim();
