import { cookies } from "next/headers";
import { Literata } from "next/font/google";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/landing/AuthPanel";
import { BookScene } from "@/components/landing/BookScene";
import styles from "@/components/landing/landing.module.css";
import { LanguagePicker } from "@/components/ui/LanguagePicker";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getUser } from "@/lib/session";
import { getBooks } from "@/lib/books";
import { knownCookie, returnCookie } from "@/lib/return-to";

// The book font in its real italic, for the one line at the bottom.
const italic = Literata({ style: "italic", subsets: ["latin"], preload: false });

/** A cloth cover with an open book on it, next to the form. */
export default async function LandingPage({ searchParams }: PageProps<"/">) {
  // Links in our emails come here when Supabase knows no other address.
  const { code, error_code: broken } = await searchParams;
  if (typeof code === "string")
    redirect(`/auth/open?code=${encodeURIComponent(code)}`);
  if (broken) redirect("/forgot?old=1");
  if (await getUser()) redirect("/library");
  const { landing } = await getMessages();
  const language = await getLanguage();
  const [beforeHeart, afterHeart] = landing.madeBy.split("❤️");
  const saved = await cookies();
  const known = saved.has(knownCookie);
  // Someone who opened a shared book should see that we know which one.
  const wanted = /^\/(?:book|read)\/([^/?]+)/.exec(
    saved.get(returnCookie)?.value ?? "",
  )?.[1];
  const book =
    wanted && getBooks(language, await getMessages()).find(({ slug }) => slug === wanted);

  return (
    <div className="relative lg:grid lg:min-h-dvh lg:grid-cols-[3fr_2fr]">
      <div className="absolute top-4 right-4 z-20 text-ink lg:top-6 lg:right-6">
        <LanguagePicker />
      </div>

      <div
        className={`${styles.cloth} relative overflow-hidden lg:sticky lg:top-0 lg:h-dvh`}
      >
        <div
          aria-hidden
          className={`${styles.frame} absolute inset-6 hidden lg:block`}
        />
        <header className="rise relative px-6 pt-6 lg:px-16 lg:pt-14 lg:text-center">
          <p className="font-serif text-section font-medium">BookedIn</p>
          <h1 className="mt-8 font-serif text-title font-medium text-balance lg:mt-4 xl:[@media(min-height:800px)]:text-display">
            {landing.headline}
          </h1>
          <p
            className={`${styles.quiet} mx-auto mt-3 hidden max-w-[36em] text-pretty lg:block`}
          >
            {landing.intro}
          </p>
        </header>
        <div className="relative mt-6 h-64 lg:mt-8 lg:h-auto">
          <BookScene t={landing} />
        </div>
      </div>

      <main className="relative bg-surface lg:flex lg:items-center">
        <div className="mx-auto w-full max-w-[448px] px-6 py-8 lg:pt-20 lg:pb-12">
          <AuthPanel known={known} book={book ? book.title : undefined} />
        </div>
        <p
          // Our Indian scripts have no italic, so they stay upright.
          className={`px-6 pb-6 text-center text-sm text-muted lg:absolute lg:inset-x-0 lg:bottom-6 lg:pb-0 ${language === "en" ? italic.className : "font-serif"}`}
        >
          {beforeHeart}
          {/* Upright: a slanted heart leans into the next word. */}
          <span className="mx-1 font-sans not-italic">❤️</span>
          {afterHeart}
        </p>
      </main>
    </div>
  );
}
