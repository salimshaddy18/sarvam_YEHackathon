type ShortLine = { text: string; at: number };

/** Lines that could be headings, for Sarvam to choose from. */
export function shortLines(text: string): ShortLine[] {
  const lines: ShortLine[] = [];
  let at = 0;
  for (const block of text.split("\n\n")) {
    if (block.length <= 80 && !/[.!?।,;:…]["'”’»)\]]*$/.test(block))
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
function numberOf(line: string) {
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
export function numberedLines(lines: ShortLine[]) {
  const run: ShortLine[] = [];
  for (const line of lines)
    if (numberOf(line.text) === run.length + 1) run.push(line);
  return run.length >= 3 ? run : [];
}

/** Marks the lines it chose, the way `splitText` reads them. */
export function markChapters(text: string, starts: ShortLine[]) {
  // One lonely heading is more likely a mistake.
  if (starts.length < 2) return text;
  let marked = "";
  let from = 0;
  for (const { at } of starts) {
    marked += `${text.slice(from, at)}# `;
    from = at;
  }
  return marked + text.slice(from);
}
