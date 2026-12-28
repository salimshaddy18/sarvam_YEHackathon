import { cookies, headers } from "next/headers";
import { defaultLanguage, isLanguage, type Language } from "./languages";
import { en, type Messages } from "./messages/en";
import { hi } from "./messages/hi";
import { mr } from "./messages/mr";
import { ta } from "./messages/ta";
import { bn } from "./messages/bn";
import { te } from "./messages/te";
import { gu } from "./messages/gu";
import { kn } from "./messages/kn";
import { ml } from "./messages/ml";
import { pa } from "./messages/pa";

const messages: Record<Language, Messages> = {
  en,
  hi,
  mr,
  ta,
  bn,
  te,
  gu,
  kn,
  ml,
  pa,
};

/** The language the person picked, or the first one their browser asks for. */
export async function getLanguage(): Promise<Language> {
  const picked = (await cookies()).get("language")?.value;
  if (isLanguage(picked)) return picked;

  const wanted = (await headers()).get("accept-language") ?? "";
  return (
    wanted
      .split(",")
      .map((part) => part.trim().slice(0, 2).toLowerCase())
      .find(isLanguage) ?? defaultLanguage
  );
}

/** All text in one language, such as that of a talk with a book. */
export const messagesIn = (language: Language) => messages[language];

/** All text for the current language. Use this in server components. */
export async function getMessages(): Promise<Messages> {
  return messages[await getLanguage()];
}
