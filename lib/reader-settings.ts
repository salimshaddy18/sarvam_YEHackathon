/** How someone likes their pages, kept in a cookie so there is no flash. */
export const looks = ["paper", "plain", "night"] as const;
/** Text size and line height in pixels. The second is the one in DESIGN.md. */
export const sizes = [
  [17, 28],
  [19, 32],
  [22, 36],
  [25, 40],
  [29, 46],
] as const;

export type ReaderSettings = { size: number; look: (typeof looks)[number] };
export const settingsCookie = "reader";

export function parseSettings(value = ""): ReaderSettings {
  const [size, look] = value.split(":");
  return {
    size: size in sizes ? Number(size) : 1,
    look: looks.find((known) => known === look) ?? "paper",
  };
}
export const formatSettings = ({ size, look }: ReaderSettings) =>
  `${size}:${look}`;
