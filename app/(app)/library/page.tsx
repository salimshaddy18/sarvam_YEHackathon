import { LibraryBrowser } from "@/components/library/LibraryBrowser";
import { PageTransition } from "@/components/ui/PageTransition";
import { getBooks } from "@/lib/books";
import { genres } from "@/lib/books/shared";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireUser } from "@/lib/session";

export default async function LibraryPage({
  searchParams,
}: PageProps<"/library">) {
  const { q, genre } = await searchParams;
  const user = await requireUser();
  const messages = await getMessages();

  return (
    <PageTransition>
      <main className="px-6">
        <LibraryBrowser
          books={getBooks(await getLanguage(), messages)}
          progress={await getProgress(user)}
          username={user.username}
          initial={{
            search: typeof q === "string" ? q : "",
            genre: genres.find((known) => known === genre) ?? null,
          }}
        />
      </main>
    </PageTransition>
  );
}
