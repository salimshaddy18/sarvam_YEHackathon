"use client";

import { createContext, use, type ReactNode } from "react";
import type { Language } from "./languages";
import type { Messages } from "./messages/en";

const I18nContext = createContext<{
  language: Language;
  messages: Messages;
} | null>(null);

export function I18nProvider({
  language,
  messages,
  children,
}: {
  language: Language;
  messages: Messages;
  children: ReactNode;
}) {
  return <I18nContext value={{ language, messages }}>{children}</I18nContext>;
}

/** All text for the current language. Use this in client components. */
export function useI18n() {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n needs I18nProvider above it");
  return value;
}
