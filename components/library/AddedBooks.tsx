import { Plus } from "lucide-react";
import Link from "next/link";
import { Section } from "@/components/profile/Section";
import { buttonStyle } from "@/components/ui/Button";
import { getAllBooks } from "@/lib/books/library";
import { getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";
import { BookLink } from "./BookLink";

/** Private books: the ones you added, and the ones friends shared with you. */
export async function AddedBooks({ user }: { user: User }) {
  const { addBook: t, sharing } = await getMessages();
  const added = (await getAllBooks()).filter((book) => book.addedBy);
  const rows = [
    [t.yours, added.filter((book) => book.addedBy?.id === user.id)],
    [sharing.fromFriends, added.filter((b) => b.addedBy?.id !== user.id)],
  ] as const;
  return (
    <Section id="added-books" title={t.yours}>
      {rows.map(
        ([title, books], index) =>
          books.length > 0 && (
            <div key={title} className="mb-6">
              {index > 0 && <h3 className="mb-2 font-medium">{title}</h3>}
              <ul className="-mx-6 -mt-2 flex gap-8 overflow-x-auto px-6 pt-2 pb-2 [scrollbar-width:none] md:mx-0 md:px-0">
                {books.map((book) => (
                  <li key={book.slug} className="shrink-0 pr-2">
                    <BookLink book={book} morph={false} />
                  </li>
                ))}
              </ul>
            </div>
          ),
      )}
      {added.length === 0 && (
        <p className="mb-4 text-pretty text-muted">{t.none}</p>
      )}
      <Link
        href="/library/add"
        prefetch
        className={`gap-2 ${buttonStyle("quiet")}`}
      >
        <Plus aria-hidden size={20} strokeWidth={1.5} />
        {t.title}
      </Link>
    </Section>
  );
}
