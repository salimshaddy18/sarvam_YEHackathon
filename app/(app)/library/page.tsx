import type { Metadata } from "next";
import { LibraryBrowser } from "@/components/library/LibraryBrowser";
import { PageTransition } from "@/components/ui/PageTransition";
import { getAllBooks, getHiddenBooks } from "@/lib/books/library";
import { genres } from "@/lib/books/shared";
import { favouritesFirst } from "@/lib/card";
import { getCard, getName } from "@/lib/card-store";
import { today } from "@/lib/habit";
import { getReadingDays } from "@/lib/habit-store";
import { getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireMe, requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).dock.library} · BookedIn` };
}

export default async function LibraryPage({
  searchParams,
}: PageProps<"/library">) {
  const { q, genre } = await searchParams;
  const me = await requireMe();
  const [books, hidden, card, name, progress, days] = await Promise.all([
    getAllBooks(),
    getHiddenBooks(),
    getCard(me),
    requireUser().then(getName),
    getProgress(me),
    getReadingDays(me),
  ]);

  return (
    <PageTransition>
      <main className="px-6">
        <LibraryBrowser
          books={books.filter((book) => !hidden.has(book.slug))}
          progress={progress}
          name={name}
          genres={favouritesFirst(card.genres)}
          habit={days && { days, today: today(), goal: card.minutes }}
          initial={{
            search: typeof q === "string" ? q : "",
            genre: genres.find((known) => known === genre) ?? null,
          }}
        />
      </main>
    </PageTransition>
  );
}
