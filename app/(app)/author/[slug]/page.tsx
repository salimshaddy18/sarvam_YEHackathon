import Link from "next/link";
import { notFound } from "next/navigation";
import { getShelfBooks } from "@/components/profile/authors";
import { FavouriteButton } from "@/components/profile/FavouriteButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

/** Classic authors have no account here, so their page is information only. */
export default async function AuthorPage({
  params,
}: PageProps<"/author/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();
  const messages = await getMessages();
  const books = getShelfBooks(await getLanguage(), messages).filter(
    (book) => book.authorSlug === slug,
  );
  if (books.length === 0) notFound();

  return (
    <PageTransition>
      <main className="mx-auto max-w-[720px] px-6 pt-8 lg:pt-12">
        <h1 className="font-serif text-title font-medium">{books[0].author}</h1>
        <FavouriteButton
          username={user.username}
          onDevice={user.id === null}
          author={slug}
        />
        <h2 className="mt-8 font-serif text-section font-medium">
          {messages.profile.books}
        </h2>
        <ul className="mt-2 divide-y divide-line">
          {books.map((book) => (
            <li key={book.slug}>
              <Link
                href={`/book/${book.slug}`}
                className="flex min-h-12 items-center text-accent"
              >
                {book.title}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </PageTransition>
  );
}
