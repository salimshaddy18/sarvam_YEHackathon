import { Plus } from "lucide-react";
import Link from "next/link";
import { BookLink } from "@/components/library/BookLink";
import { Section } from "@/components/profile/Section";
import { buttonStyle } from "@/components/ui/Button";
import { getAllBooks } from "@/lib/books/library";
import { getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";

/** The books this person published, and the way to add one. Open to everyone. */
export async function YourBooks({ user }: { user: User }) {
  const t = (await getMessages()).author;
  const mine = (await getAllBooks()).filter(
    (book) => book.authorSlug === user.id,
  );
  return (
    <Section id="your-books" title={t.yourBooks}>
      {mine.length > 0 ? (
        <ul className="-mx-6 -mt-2 mb-6 flex gap-8 overflow-x-auto px-6 pt-2 pb-2 [scrollbar-width:none] md:mx-0 md:px-0">
          {mine.map((book) => (
            <li key={book.slug} className="shrink-0 pr-2">
              <BookLink book={book} morph={false} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-pretty text-muted">{t.anyone}</p>
      )}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/author/desk/new"
          prefetch
          className={`gap-2 ${buttonStyle("quiet")}`}
        >
          <Plus aria-hidden size={20} strokeWidth={1.5} />
          {t.publish}
        </Link>
        {mine.length > 0 && (
          <Link
            href="/author/desk"
            prefetch
            className="inline-flex min-h-12 items-center px-2 font-medium text-accent"
          >
            {t.openDesk}
          </Link>
        )}
      </div>
    </Section>
  );
}
