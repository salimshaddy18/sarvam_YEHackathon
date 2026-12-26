import type { Player, Stats } from "./shared";

export type Title =
  | "perfect"
  | "fastest"
  | "sharpest"
  | "finisher"
  | "bookworm"
  | "brave"
  | "goodSport";

/** How well a player fits each title. Zero means not at all. */
const fits: [Title, (stats: Stats) => number][] = [
  ["perfect", (s) => s.perfect],
  ["fastest", (s) => (s.right >= 3 && s.quick >= 2 ? s.quick : 0)],
  ["sharpest", (s) => (s.right >= 3 && s.wrong === 0 ? s.right : 0)],
  ["finisher", (s) => (s.last >= 40 ? s.last : 0)],
  ["bookworm", (s) => s.right],
  ["brave", (s) => s.wrong],
];

/** Everyone gets one title, and only "good sport" is ever given twice. */
export function giveTitles(players: Pick<Player, "id" | "stats">[]) {
  const given = new Map<string, Title>();
  for (const [title, fit] of fits) {
    const [best] = players
      .filter(({ id, stats }) => stats && !given.has(id) && fit(stats) > 0)
      .toSorted((a, b) => fit(b.stats!) - fit(a.stats!));
    if (best) given.set(best.id, title);
  }
  for (const { id } of players) if (!given.has(id)) given.set(id, "goodSport");
  return given;
}
