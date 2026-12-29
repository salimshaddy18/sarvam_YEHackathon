import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Ending } from "@/components/reading/ending/Ending";
import { moodOf } from "@/components/reading/voices";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { getAllBooks } from "@/lib/books/library";
import { formatDate } from "@/lib/i18n/format";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireMe, requireUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { removeEnding } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).ending.title} · BookedIn` };
}

export default async function EndingPage({
  params,
}: PageProps<"/read/ending/[slug]">) {
  const me = await requireMe();
  const { slug } = await params;
  const supabase = me.id ? await getSupabase() : null;
  const [books, messages, language, saved] = await Promise.all([
    getAllBooks(),
    getMessages(),
    getLanguage(),
    supabase
      ?.from("my_endings")
      .select("id, language, story, created_at")
      .eq("book", slug)
      .order("created_at", { ascending: false }),
    requireUser(),
  ]);
  const book = books.find((book) => book.slug === slug);
  if (!book) notFound();
  // It begins with "You finished", so first they should.
  if (((await getProgress(me))[slug] ?? 0) < book.pages && !saved?.data?.length)
    redirect(`/book/${slug}`);
  const t = messages.ending;

  return (
    <PageTransition>
      <main className="mx-auto max-w-[720px] px-6 pt-8 pb-12 lg:pt-12">
        <Link
          href="/read"
          className="inline-flex min-h-11 items-center text-sm font-medium text-accent"
        >
          {messages.relay.back}
        </Link>
        <h1 className="font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        <p className="mt-2 text-muted">{fill(t.intro, { book: book.title })}</p>
        <Ending slug={slug} mood={moodOf(book)} />

        {saved?.data && saved.data.length > 0 && (
          <section className="mt-12">
            <h2 className="font-serif text-section font-medium">{t.mine}</h2>
            <ul className="mt-2 divide-y divide-line">
              {saved.data.map((ending) => (
                <li key={ending.id} className="py-4">
                  <p className="text-sm text-muted">
                    {formatDate(new Date(ending.created_at), language, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Kolkata",
                    })}
                  </p>
                  <p
                    lang={ending.language}
                    className="mt-1 break-words whitespace-pre-line"
                  >
                    {ending.story}
                  </p>
                  <ConfirmButton
                    label={t.remove}
                    text={messages.marks.deleteAsk}
                    keep={messages.marks.keep}
                    onYes={removeEnding.bind(null, slug, ending.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </PageTransition>
  );
}
