import Image from "next/image";
import type { Book } from "@/lib/books";

/** A book cover: a classic painting with a printed paper label. */
export function Cover({
  book,
  sizes,
  label = true,
}: {
  book: Pick<Book, "slug" | "cover" | "label">;
  sizes: string;
  /** Tiny covers hide the label, because nobody could read it. */
  label?: boolean;
}) {
  return (
    <div className="@container relative aspect-[2/3] w-full overflow-hidden rounded-cover bg-line">
      <Image
        src={`/covers/${book.slug}.jpg`}
        alt=""
        fill
        sizes={sizes}
        className="object-cover"
      />
      {/* The crease where a cloth cover bends. */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-[4%] w-px bg-ink opacity-25"
      />
      {label && (
        <div
          lang="en"
          className={`absolute inset-x-[10%] bg-surface px-[5cqw] py-[5cqw] text-center font-serif text-ink ${book.label === "top" ? "top-[7%]" : "bottom-[7%]"}`}
        >
          <p className="text-[8.5cqw] leading-[1.2] font-medium text-balance">
            {book.cover.title}
          </p>
          <p className="mt-[2cqw] text-[5.5cqw] leading-[1.3] text-muted">
            {book.cover.author}
          </p>
        </div>
      )}
    </div>
  );
}
