/**
 * How one chapter fills the pages of the book. A side is one page of paper:
 * an open book shows two on each screen, a phone shows one.
 */
export type Sides = {
  /** The side on which each paragraph begins: [paragraph, side]. */
  starts: [number, number][];
  /** How many sides have text on them. */
  count: number;
};

export const sidesPerScreen = (columns: HTMLElement) =>
  Number(getComputedStyle(columns).columnCount) || 1;

export function measureSides(columns: HTMLElement, width: number): Sides {
  const from = columns.getBoundingClientRect().left;
  const perScreen = sidesPerScreen(columns);
  const sideOf = (rect: DOMRect) =>
    Math.floor(((rect.left - from) / width) * perScreen + 0.01);
  const end = [...(columns.lastElementChild?.getClientRects() ?? [])].at(-1);
  return {
    starts: [...columns.querySelectorAll<HTMLElement>("[data-n]")].map(
      (element) => [
        Number(element.dataset.n),
        sideOf(element.getClientRects()[0]),
      ],
    ),
    count: end ? sideOf(end) + 1 : 1,
  };
}
