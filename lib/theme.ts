/** Whether the lamp is off, kept in a cookie so there is no flash. */
export const themeCookie = "theme";
export type Theme = "light" | "dark";

/** The colours of the app. Each works by lamplight too, see app/globals.css. */
export const palettes = ["banyan", "ocean", "rose", "jamun", "marigold"] as const;
export type Palette = (typeof palettes)[number];
export const paletteCookie = "palette";
export const paletteOf = (value?: string): Palette =>
  palettes.find((palette) => palette === value) ?? "banyan";
