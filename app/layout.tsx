import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  Inter,
  Literata,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
  Noto_Serif_Devanagari,
  Noto_Serif_Tamil,
} from "next/font/google";
import { I18nProvider } from "@/lib/i18n/client";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { paletteCookie, paletteOf, themeCookie } from "@/lib/theme";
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

const fonts = [
  literata,
  inter,
  serifDevanagari,
  sansDevanagari,
  serifTamil,
  sansTamil,
];

export async function generateMetadata(): Promise<Metadata> {
  const { landing } = await getMessages();
  return { title: "BookedIn", description: landing.intro };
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
      </body>
    </html>
  );
}
