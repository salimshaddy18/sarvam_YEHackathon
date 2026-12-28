import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/landing/AuthPanel";
import { BookScene } from "@/components/landing/BookScene";
import styles from "@/components/landing/landing.module.css";
import { LanguagePicker } from "@/components/ui/LanguagePicker";
import { getMessages } from "@/lib/i18n/server";
import { getUser } from "@/lib/session";
import { knownCookie } from "@/lib/return-to";

/** A cloth cover with an open book on it, next to the form. */
export default async function LandingPage({ searchParams }: PageProps<"/">) {
  // Links in our emails come here when Supabase knows no other address.
  const { code, error_code: broken } = await searchParams;
  if (typeof code === "string")
    redirect(`/auth/open?code=${encodeURIComponent(code)}`);
  if (broken) redirect("/forgot?old=1");
  if (await getUser()) redirect("/library");
  const { landing } = await getMessages();
  const known = (await cookies()).has(knownCookie);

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
        <div className="mx-auto w-full max-w-[448px] px-6 py-8 lg:pt-20 lg:pb-8">
          <AuthPanel known={known} />
        </div>
      </main>
    </div>
  );
}
