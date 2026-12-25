import Image from "next/image";
import type { Book } from "@/lib/books";

/** The real cover of an early edition, in its true proportions. */
export function Cover({
  book,
  large = false,
}: {
  book: Pick<Book, "slug" | "cover">;
  large?: boolean;
}) {
  const src = `/editions/${book.slug}.jpg`;
  return (
    <span
      className="relative block w-full overflow-hidden rounded-cover bg-line"
      style={{ aspectRatio: `${book.cover.width} / ${book.cover.height}` }}
    >
      {/* Every screen asks for this same small file, so a cover that glides to
          the book page is already loaded. The sharp one then covers it. */}
      <Image
        src={src}
        alt=""
        fill
        sizes="168px"
        loading={large ? "eager" : "lazy"}
        decoding={large ? "sync" : "async"}
        className="object-cover"
      />
      {large && (
        <Image src={src} alt="" fill sizes="280px" className="object-cover" />
      )}
      {/* Keeps pale title pages apart from the pale background. */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-cover border border-ink/15"
      />
    </span>
  );
}
