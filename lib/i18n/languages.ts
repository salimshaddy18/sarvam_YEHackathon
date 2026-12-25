export const languages = {
  en: "English",
  hi: "हिन्दी",
  mr: "मराठी",
  ta: "தமிழ்",
} as const;

export type Language = keyof typeof languages;
export const defaultLanguage: Language = "en";

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && Object.hasOwn(languages, value);

/** Puts values into a message: fill("Hello, {name}", { name: "Meera" }). */
export const fill = (
  message: string,
  values: Record<string, string | number>,
) =>
  message.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match));
