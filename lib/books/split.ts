import type { BookText, Paragraph } from "./text";

/** The same length as in scripts/build_texts.py. */
const wordsPerPage = 275;

/**
 * "Chapter 3", "अध्याय १", or a line that starts with #. Everyday words such as
 * "part" only count when a number follows.
 */
export const chapterStart =
  /^(#+\s*\S|(chapter|part|भाग|பகுதி|பாகம்|ভাগ|পর্ব|భాగం|ભાગ|ಭಾಗ|ഭാഗം|ਭਾਗ)\s+(\p{Nd}|[ivxlc]+\b|one\b|two\b|three\b|four\b|five\b|six\b|seven\b|eight\b|nine\b|ten\b)|(prologue|epilogue|अध्याय|प्रस्तावना|उपसंहार|प्रकरण|அத்தியாயம்|முன்னுரை|முடிவுரை|অধ্যায়|ভূমিকা|উপসংহার|అధ్యాయం|ముందుమాట|ముగింపు|પ્રકરણ|પ્રસ્તાવના|ઉપસંહાર|ಅಧ್ಯಾಯ|ಮುನ್ನುಡಿ|ಉಪಸಂಹಾರ|അധ്യായം|അദ്ധ്യായം|ആമുഖം|ഉപസംഹാരം|ਅਧਿਆਇ|ਕਾਂਡ|ਮੁੱਖਬੰਧ)([\s:.\d]|$))/iu;

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/**
 * Turns an author's plain text into chapters and pages. Comments point at
 * paragraph numbers, so once people have commented, do not change how this
 * splits paragraphs.
 */
export function splitText(
  raw: string,
  title: string,
): BookText & { words: number } {
  const text = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\u00a0]+/g, " ")
    .trim();
  // Some people leave an empty line between paragraphs, others do not.
  const spaced = /\n *\n/.test(text);
  const blocks = text
    .split(spaced ? /\n(?: *\n)+/ : /\n/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((lines) => lines.length > 0);

  const chapters: BookText["chapters"] = [];
  const paragraphs: Paragraph[] = [];
  const add = (lines: string[]) => {
    if (lines.length === 0) return;
    if (chapters.length === 0) chapters.push({ title, start: 0 });
    // Long lines were only wrapped to fit. Short ones are verse, so keep them.
    const wrapped = lines.slice(0, -1).every((line) => line.length > 50);
    paragraphs.push(lines.join(wrapped ? " " : "\n"));
  };

  for (const lines of blocks) {
    const [first, ...rest] = lines;
    if (first.length > 80 || !chapterStart.test(first)) {
      add(lines);
      continue;
    }
    const name = first.replace(/^#+\s*/, "").replace(/\.$/, "");
    const last = chapters.at(-1);
    // "Part One" may stand right before its first chapter.
    if (last && last.start === paragraphs.length) {
      chapters.pop();
      chapters.push({ title: name, start: last.start, part: last.title });
    } else chapters.push({ title: name, start: paragraphs.length });
    add(rest);
  }
  // A heading with nothing under it.
  if (chapters.at(-1)?.start === paragraphs.length) chapters.pop();

  // A page holds whole paragraphs, and every chapter starts on a new page.
  const starts = new Set(chapters.map((chapter) => chapter.start));
  const pages: number[] = [];
  let words = 0;
  let onPage = 0;
  paragraphs.forEach((paragraph, index) => {
    const size = countWords(paragraph as string);
    words += size;
    if (starts.has(index) || onPage + size > wordsPerPage) {
      pages.push(index);
      onPage = 0;
    }
    onPage += size;
  });
  return { chapters, pages, paragraphs, words };
}
