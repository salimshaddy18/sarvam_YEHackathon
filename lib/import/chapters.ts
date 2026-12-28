type ShortLine = { text: string; at: number };

/** "● Delacroix" and "- eggs" are items on a list. "— I —" is not. */
const listItem = /^([●•▪◦‣■□➢✓*]|[-–—]\s(?!.*[-–—]$))/u;
/** "Clark.... Delacroix" in quotes, from start to end, is somebody talking. */
const speech = /^["“”'‘«][^"“”»]*[.!?…,—–][^"“”»]*["”'’»]$/u;

/** Lines that could be headings, for Sarvam to choose from. */
export function shortLines(text: string): ShortLine[] {
  const lines: ShortLine[] = [];
  let at = 0;
  for (const block of text.split("\n\n")) {
    if (
      block.length <= 80 &&
      /[\p{L}\p{N}]/u.test(block) &&
      !/[.!?।,;:…]["'”’»)\]]*$/.test(block) &&
      !listItem.test(block) &&
      !speech.test(block)
    )
      lines.push({ text: block.replace(/\n/g, " "), at });
    at += block.length + 2;
  }
  // Numbered lines are the best guesses when there are too many.
  const numbered = /^(\d{1,3}|[०-९]{1,3}|[௦-௯]{1,3}|[ivxlc]{1,7})\b/i;
  return lines.length <= 400
    ? lines
    : lines.filter((line) => numbered.test(line.text)).slice(0, 400);
}

const digits: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };

/** 3 for "3. The Well", "III · The Well", "३" and "௩". */
export function numberOf(line: string) {
  const start = /^([\p{Nd}]{1,3}|[ivxlc]{1,8})(?=$|[\s.):·–—-])/iu.exec(
    line,
  )?.[1];
  if (!start) return null;
  if (/^\p{Nd}/u.test(start))
    // Every script keeps its ten digits in a row, starting with zero.
    return Number(
      [...start]
        .map((digit) => {
          const code = digit.codePointAt(0)!;
          return code < 0x80 ? digit : (code - 0x966) % 0x80;
        })
        .join(""),
    );
  const values = [...start.toLowerCase()].map((letter) => digits[letter]);
  return values.reduce(
    (sum, value, i) => sum + (value < (values[i + 1] ?? 0) ? -value : value),
    0,
  );
}

/** Lines that count up from one, which need no guessing. */
export function numberedLines(text: string, lines: ShortLine[]) {
  const numbers = lines.map((line) => numberOf(line.text));
  const real = new Set(withStory(text, lines));
  const ones = lines.filter((line, i) => numbers[i] === 1 && real.has(line));
  // Parts inside stories start again at one. Then the titles matter more.
  if (ones.length > 1) return [];
  // A list of contents counts up too, so try again from every "1".
  for (let first = 0; first < lines.length; first += 1) {
    if (numbers[first] !== 1) continue;
    const run = [lines[first]];
    let last = 1;
    let at = first;
    for (;;) {
      // One number may be lost, such as one taken for a page number.
      const next = [last + 1, last + 2]
        .map((number) => numbers.indexOf(number, at + 1))
        .find((index) => index > 0);
      if (next === undefined) break;
      run.push(lines[next]);
      last = numbers[next]!;
      at = next;
    }
    if (run.length < 3) continue;
    if (withStory(text, run).length >= run.length * 0.8) return run;
  }
  return [];
}

/**
 * Leaves out lines that cannot start a chapter because no story follows them,
 * such as names on a list. Two headings in a row are fine: "Part One" often
 * stands right before its first chapter.
 */
function withStory(text: string, starts: ShortLine[]) {
  const followed = starts.map(({ text: line, at }, i) =>
    Boolean(text.slice(at + line.length, starts[i + 1]?.at).trim()),
  );
  return starts.filter(
    (_, i) => followed[i] || (followed[i + 1] && (i === 0 || followed[i - 1])),
  );
}

/**
 * Each line with the number of words up to the next one, which tells a title
 * from a sign on a wall. A title right above "I" shares its number.
 */
export function withWords(text: string, lines: ShortLine[]) {
  const words = lines.map(
    ({ text: line, at }, i) =>
      text
        .slice(at + line.length, lines[i + 1]?.at)
        .split(/\s+/)
        .filter(Boolean).length,
  );
  for (let i = words.length - 2; i >= 0; i -= 1) words[i] ||= words[i + 1];
  return lines.map((line, i) => `${line.text} (${words[i]})`);
}

/** Marks the lines it chose, the way `splitText` reads them. */
export function markChapters(text: string, starts: ShortLine[]) {
  const real = withStory(text, starts);
  // One lonely heading is more likely a mistake, and so are its title and
  // author at the top. Then the book is one piece.
  const chapters = real.filter(({ text: line, at }, i) =>
    text.slice(at + line.length, real[i + 1]?.at).trim(),
  );
  if (chapters.length < 2) return text;
  let marked = "";
  let from = 0;
  for (const { at } of real) {
    marked += `${text.slice(from, at)}# `;
    from = at;
  }
  return marked + text.slice(from);
}
