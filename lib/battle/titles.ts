import type { PartyTitle, Player, Room, Stats } from "./shared";

export type Title =
  | "perfect"
  | "fastest"
  | "sharpest"
  | "finisher"
  | "bookworm"
  | "brave"
  | "goodSport";

/** How well a player fits each title. Zero means not at all. */
const fits: [Title, (stats: Stats, naming: boolean) => number][] = [
  ["perfect", (s) => s.perfect],
  ["fastest", (s, naming) => (s.right >= 3 && s.quick >= (naming ? 12 : 2) ? s.quick : 0)],
  ["sharpest", (s) => (s.right >= 3 && s.wrong === 0 ? s.right : 0)],
  ["finisher", (s) => (s.last >= 40 ? s.last : 0)],
  ["bookworm", (s) => s.right],
  ["brave", (s) => s.wrong],
];

/** Everyone gets one title, and only "good sport" is ever given twice. */
export function giveTitles(
  players: Pick<Player, "id" | "stats">[],
  naming: boolean,
) {
  const given = new Map<string, Title>();
  for (const [title, fit] of fits) {
    const [best] = players
      .filter(({ id, stats }) => stats && !given.has(id) && fit(stats, naming) > 0)
      .toSorted((a, b) => fit(b.stats!, naming) - fit(a.stats!, naming));
    if (best) given.set(best.id, title);
  }
  for (const { id } of players) if (!given.has(id)) given.set(id, "goodSport");
  return given;
}

/**
 * What the AI calls everyone at the end, if this game has that. In Book with
 * Friends, the questions decide who read the book and who surely did not.
 */
export function callNames({ status, players, party, quiz }: Room) {
  const names: Record<string, PartyTitle | "reader" | "faker"> = { ...party?.titles };
  const right = quiz?.right;
  if (status !== "finished" || !right || players.length < 2) return names;
  const counts = players.map(({ id }) => right[id] ?? 0);
  const [most, least] = [Math.max(...counts), Math.min(...counts)];
  if (most > least)
    for (const { id } of players) {
      if (right[id] === most) names[id] = "reader";
      else if ((right[id] ?? 0) === least) names[id] = "faker";
    }
  return names;
}
