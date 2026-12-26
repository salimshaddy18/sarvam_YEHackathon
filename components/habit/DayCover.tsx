import { Cover } from "@/components/library/Cover";
import type { Book } from "@/lib/books";

export type HabitBook = Pick<Book, "slug" | "title" | "author" | "cover">;

/** The book of a day. A second one peeks out from behind it. */
export function DayCover({
  slugs,
  books,
}: {
  slugs: string[];
  books: HabitBook[];
}) {
  const [first, second] = slugs.flatMap(
    (slug) => books.find((book) => book.slug === slug) ?? [],
  );
  // The author took it down since. The day still counts.
  if (!first)
    return <span className="block aspect-2/3 w-full rounded-cover bg-accent" />;
  return (
    <span className="relative block">
      {second && (
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 origin-bottom-right rotate-6"
        >
          <Cover book={second} />
        </span>
      )}
      <span className="relative block">
        <Cover book={first} />
      </span>
    </span>
  );
}

/** "Dracula, Emma", for people who cannot see the covers. */
export const titlesOf = (slugs: string[], books: HabitBook[]) =>
  slugs
    .flatMap((slug) => books.find((book) => book.slug === slug)?.title ?? [])
    .join(", ");
