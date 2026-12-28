import type { Spot } from "./storage";

/*
 * Finds which screen of a laid out chapter a letter is on, and the other way
 * round. Letters do not move when the text size changes, but pages do.
 */

/** The text of one paragraph, letter by letter. */
function lettersOf(paragraph: HTMLElement) {
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const text = nodes.map((node) => node.data).join("");
  const range = document.createRange();
  return {
    text,
    /** Where a letter stands, or undefined for a space that takes no room. */
    box(letter: number) {
      let at = letter;
      for (const node of nodes) {
        if (at < node.length) {
          range.setStart(node, at);
          range.setEnd(node, at + 1);
          return range.getClientRects()[0] as DOMRect | undefined;
        }
        at -= node.length;
      }
    },
  };
}

/** The first letter from here on that is not a space. */
const solidFrom = (text: string, letter: number) => {
  const next = text.slice(letter).search(/\S/);
  return next < 0 ? -1 : letter + next;
};

const screenIn = (columns: HTMLElement, width: number) => {
  const { left } = columns.getBoundingClientRect();
  return (box: DOMRect) => Math.floor((box.left - left) / width + 0.01);
};

/** The screen a bookmark is on, or null if it is not in this chapter. */
export function screenOf(columns: HTMLElement, width: number, spot: Spot) {
  const paragraph = columns.querySelector<HTMLElement>(
    `[data-n="${spot.paragraph}"]`,
  );
  if (!paragraph) return null;
  const { text, box } = lettersOf(paragraph);
  const found =
    box(Math.max(0, solidFrom(text, spot.letter))) ??
    paragraph.getClientRects()[0];
  return found ? screenIn(columns, width)(found) : null;
}

/** The first letter on a screen. */
export function spotOn(
  columns: HTMLElement,
  width: number,
  screen: number,
): Spot | null {
  const screenAt = screenIn(columns, width);
  for (const paragraph of columns.querySelectorAll<HTMLElement>("[data-n]")) {
    const end = [...paragraph.getClientRects()].at(-1);
    if (!end || screenAt(end) < screen) continue;
    const { text, box } = lettersOf(paragraph);
    // Letters only ever move on to later screens, so halve the search.
    let low = 0;
    let high = text.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      const solid = solidFrom(text, middle);
      const at = solid < 0 ? undefined : box(solid);
      if (at && screenAt(at) < screen) low = solid + 1;
      else high = middle;
    }
    const letter = solidFrom(text, low);
    if (letter >= 0) return { paragraph: Number(paragraph.dataset.n), letter };
  }
  return null;
}
