import { LibraryBrowser } from "@/components/library/LibraryBrowser";
import { PageTransition } from "@/components/ui/PageTransition";
import { getAllBooks } from "@/lib/books/library";
import { genres } from "@/lib/books/shared";
import { favouritesFirst } from "@/lib/card";
import { getCard, getName } from "@/lib/card-store";
import { getProgress } from "@/lib/progress";
import { requireUser } from "@/lib/session";

export default async function LibraryPage({
  searchParams,
}: PageProps<"/library">) {
  const { q, genre } = await searchParams;
  const user = await requireUser();
  const [card, name, progress] = await Promise.all([
    getCard(user),
    getName(user),
    getProgress(user),
  ]);

  return (
    <PageTransition>
      <main className="px-6">
        <LibraryBrowser
          books={await getAllBooks()}
          progress={progress}
          name={name}
          genres={favouritesFirst(card.genres)}
          initial={{
            search: typeof q === "string" ? q : "",
            genre: genres.find((known) => known === genre) ?? null,
          }}
        />
      </main>
    </PageTransition>
  );
}
