export const languages = {
  en: "English",
  hi: "हिन्दी",
  mr: "मराठी",
  ta: "தமிழ்",
  bn: "বাংলা",
  te: "తెలుగు",
  gu: "ગુજરાતી",
  kn: "ಕನ್ನಡ",
  ml: "മലയാളം",
  pa: "ਪੰਜਾਬੀ",
} as const;

export type Language = keyof typeof languages;
export const defaultLanguage: Language = "en";

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && Object.hasOwn(languages, value);

/** A text that is not in every language yet. English is always there. */
export type Texts = { en: string } & Partial<Record<Language, string>>;

export const inLanguage = (texts: Texts, language: Language) =>
  texts[language] ?? texts.en;

/** Puts values into a message: fill("Hello, {name}", { name: "Meera" }). */
export const fill = (
  message: string,
  values: Record<string, string | number>,
) =>
  message.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match));

/** The languages as choices for `components/ui/Select.tsx`. */
export const languageOptions = Object.entries(languages).map(
  ([value, label]) => ({ value, label, lang: value }),
);
