/** Whether the lamp is off, kept in a cookie so there is no flash. */
export const themeCookie = "theme";
export type Theme = "light" | "dark";

/** The colours of the app. Each works by lamplight too, see app/globals.css. */
export const palettes = ["banyan", "ocean", "rose", "jamun", "marigold"] as const;
export type Palette = (typeof palettes)[number];
export const paletteCookie = "palette";
export const paletteOf = (value?: string): Palette =>
  palettes.find((palette) => palette === value) ?? "banyan";

/** `--paper` of each palette, for the bars around the app on a phone. Keep these
 * the same as in app/globals.css. */
export const papers: Record<Palette, Record<Theme, string>> = {
  banyan: { light: "#f3ead7", dark: "#1a1612" },
  ocean: { light: "#ebf0f2", dark: "#11181f" },
  rose: { light: "#f5ebe7", dark: "#1d1316" },
  jamun: { light: "#f0ecf2", dark: "#17121d" },
  marigold: { light: "#f7eed9", dark: "#1d150c" },
};

/** Gives those bars the new paper at once, when someone changes it. */
export const colourBars = () =>
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      getComputedStyle(document.documentElement)
        .getPropertyValue("--paper")
        .trim(),
    );
