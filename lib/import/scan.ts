import { chapterStart } from "../books/split";
import { endsSentence, joinLines, tidy } from "./pages";

/** Each page costs credits, so a scanned book is read up to here for now. */
export const mostScanned = 30;

/** One piece of a page, as Sarvam's Document AI saw it. */
export type Block = { tag: string; text: string };

/** Not part of the story: page numbers, notes, and descriptions of pictures. */
const aside =
  /^(header|footer|footnote|page-number|folio|table|image|photograph|chart|diagram|advertisement|signature)/;

/** Turns the pages of a scan into plain text the way `splitText` reads it. */
export function scanToText(pages: Block[][]) {
  const parts: string[] = [];
  /** Whether the last part may go on over the page. */
  let open = false;
  for (const page of pages) {
    const blocks = page
      .filter(({ tag }) => !aside.test(tag))
      .map(({ tag, text }) => ({
        tag,
        text: tidy(text).replace(/\s*\n\s*/g, "\n"),
      }))
      .filter(({ text }) => text);
    for (const [index, { tag, text }] of blocks.entries()) {
      const heading =
        text.length <= 80 &&
        (tag === "chapter-title" || chapterStart.test(text));
      if (heading)
        parts.push(`# ${text.replace(/^#+\s*/, "").replace(/\n/g, " ")}`);
      else if (index === 0 && open && tag === "paragraph")
        parts.push(joinLines(parts.pop()!, text));
      else parts.push(text);
      open = tag === "paragraph" && !heading && !endsSentence.test(text);
    }
  }
  return parts.join("\n\n");
}
