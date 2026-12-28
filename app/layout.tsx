import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import {
  Inter,
  Literata,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Gujarati,
  Noto_Sans_Gurmukhi,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Gujarati,
  Noto_Serif_Gurmukhi,
  Noto_Serif_Kannada,
  Noto_Serif_Malayalam,
  Noto_Serif_Tamil,
  Noto_Serif_Telugu,
} from "next/font/google";
import { VisitCounter } from "@/components/VisitCounter";
import { I18nProvider } from "@/lib/i18n/client";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { paletteCookie, paletteOf, papers, themeCookie } from "@/lib/theme";
import "./globals.css";

const literata = Literata({ variable: "--font-literata", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Browsers fetch these only when a page uses the script.
const serifDevanagari = Noto_Serif_Devanagari({
  variable: "--font-serif-devanagari",
  subsets: ["devanagari"],
  preload: false,
});
const sansDevanagari = Noto_Sans_Devanagari({
  variable: "--font-sans-devanagari",
  subsets: ["devanagari"],
  preload: false,
});
const serifTamil = Noto_Serif_Tamil({
  variable: "--font-serif-tamil",
  subsets: ["tamil"],
  preload: false,
});
const sansTamil = Noto_Sans_Tamil({
  variable: "--font-sans-tamil",
  subsets: ["tamil"],
  preload: false,
});
const serifBengali = Noto_Serif_Bengali({
  variable: "--font-serif-bengali",
  subsets: ["bengali"],
  preload: false,
});
const sansBengali = Noto_Sans_Bengali({
  variable: "--font-sans-bengali",
  subsets: ["bengali"],
  preload: false,
});
const serifTelugu = Noto_Serif_Telugu({
  variable: "--font-serif-telugu",
  subsets: ["telugu"],
  preload: false,
});
const sansTelugu = Noto_Sans_Telugu({
  variable: "--font-sans-telugu",
  subsets: ["telugu"],
  preload: false,
});
const serifGujarati = Noto_Serif_Gujarati({
  variable: "--font-serif-gujarati",
  subsets: ["gujarati"],
  preload: false,
});
const sansGujarati = Noto_Sans_Gujarati({
  variable: "--font-sans-gujarati",
  subsets: ["gujarati"],
  preload: false,
});
const serifKannada = Noto_Serif_Kannada({
  variable: "--font-serif-kannada",
  subsets: ["kannada"],
  preload: false,
});
const sansKannada = Noto_Sans_Kannada({
  variable: "--font-sans-kannada",
  subsets: ["kannada"],
  preload: false,
});
const serifMalayalam = Noto_Serif_Malayalam({
  variable: "--font-serif-malayalam",
  subsets: ["malayalam"],
  preload: false,
});
const sansMalayalam = Noto_Sans_Malayalam({
  variable: "--font-sans-malayalam",
  subsets: ["malayalam"],
  preload: false,
});
const serifGurmukhi = Noto_Serif_Gurmukhi({
  variable: "--font-serif-gurmukhi",
  subsets: ["gurmukhi"],
  preload: false,
});
const sansGurmukhi = Noto_Sans_Gurmukhi({
  variable: "--font-sans-gurmukhi",
  subsets: ["gurmukhi"],
  preload: false,
});

const fonts = [
  literata,
  inter,
  serifDevanagari,
  sansDevanagari,
  serifTamil,
  sansTamil,
  serifBengali,
  sansBengali,
  serifTelugu,
  sansTelugu,
  serifGujarati,
  sansGujarati,
  serifKannada,
  sansKannada,
  serifMalayalam,
  sansMalayalam,
  serifGurmukhi,
  sansGurmukhi,
];

export async function generateMetadata(): Promise<Metadata> {
  const { landing } = await getMessages();
  return {
    title: "BookedIn",
    description: landing.intro,
    appleWebApp: { capable: true, title: "BookedIn" },
  };
}

/** The phone colours its own bars like the paper. */
export async function generateViewport(): Promise<Viewport> {
  const saved = await cookies();
  const paper = papers[paletteOf(saved.get(paletteCookie)?.value)];
  const dark = saved.get(themeCookie)?.value === "dark";
  return { themeColor: dark ? paper.dark : paper.light };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const language = await getLanguage();
  const saved = await cookies();
  const theme = saved.get(themeCookie)?.value;
  return (
    <html
      lang={language}
      data-theme={theme === "dark" ? "dark" : "light"}
      data-palette={paletteOf(saved.get(paletteCookie)?.value)}
      className={`${fonts.map((font) => font.variable).join(" ")} antialiased`}
    >
      <body className="paper min-h-dvh font-sans">
        <I18nProvider language={language} messages={await getMessages()}>
          {children}
        </I18nProvider>
        <VisitCounter />
      </body>
    </html>
  );
}
