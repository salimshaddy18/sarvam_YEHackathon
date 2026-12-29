/*
 * Finds where the small signs in the margin go: one beside each line that has a
 * voice note or a comment, so people see them without pressing anything.
 */

export type Flag = {
  /** The lines it stands for. Signs that would touch become one. */
  keys: string[];
  spoken: boolean;
  screen: number;
  /** From the top of the page, and from the left edge of its screen. */
  top: number;
  left: number;
};

/** The size of what you tap. */
export const flagSize = 44;

export function findFlags(
  columns: HTMLElement,
  width: number,
  spoken: Set<string>,
  written: Set<string>,
): Flag[] {
  const pane = columns.parentElement!.getBoundingClientRect();
  const style = getComputedStyle(columns);
  const perScreen = Number(style.columnCount) || 1;
  const pitch = width / perScreen;
  const margin = parseFloat(style.columnGap) / 2;
  const flags: (Flag & { column: number })[] = [];

  // In the order they stand in the book.
  for (const line of columns.querySelectorAll<HTMLElement>("[data-line]")) {
    const key = line.dataset.line!;
    if (!spoken.has(key) && !written.has(key)) continue;
    const box = line.getClientRects()[0];
    if (!box) continue;
    const column = Math.floor((box.left - pane.left) / pitch + 0.01);
    const top = box.top - pane.top + box.height / 2 - flagSize / 2;
    const before = flags.at(-1);
    if (before?.column === column && top - before.top < flagSize) {
      before.keys.push(key);
      before.spoken ||= spoken.has(key);
      continue;
    }
    const screen = Math.floor(column / perScreen);
    flags.push({
      keys: [key],
      spoken: spoken.has(key),
      screen,
      column,
      top,
      // In the margin before the text. A phone's is narrow, so it starts at
      // the edge of the screen there.
      left: Math.max(
        0,
        (column - screen * perScreen) * pitch + margin - flagSize,
      ),
    });
  }
  return flags;
}
