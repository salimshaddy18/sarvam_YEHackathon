import Image from "next/image";
import type { Book } from "@/lib/books";

const cloths = [
  "bg-accent text-on-accent",
  "bg-ink text-paper",
  "bg-muted text-paper",
];

/** For a new book without a picture: its title stamped on plain cloth. */
function ClothCover({
  book,
}: {
  book: Pick<Book, "slug" | "title" | "author">;
}) {
  // The same book always gets the same cloth.
  const cloth = cloths[book.slug.charCodeAt(book.slug.length - 1) % 3];
  return (
    <span aria-hidden className={`@container absolute inset-0 ${cloth}`}>
      <span className="absolute inset-[5%] border-[3px] border-double border-current opacity-60" />
      <span className="absolute inset-[12%] flex flex-col items-center justify-between text-center font-serif">
        <span className="my-auto line-clamp-5 max-w-full text-[11cqw] leading-[1.3] font-medium text-balance break-words">
          {book.title}
        </span>
        <span className="line-clamp-2 max-w-full border-t border-current pt-[3cqw] text-[6.5cqw] leading-[1.4] break-words">
          {book.author}
        </span>
      </span>
    </span>
  );
}

/** The real cover of the book, in its true proportions. */
export function Cover({
  book,
  large = false,
}: {
  book: Pick<Book, "slug" | "title" | "author" | "cover">;
  large?: boolean;
}) {
  const { src, width, height } = book.cover;
  // Authors' pictures were already made small when they were uploaded.
  const ready = src?.startsWith("http");
  return (
    <span
      className="relative block w-full overflow-hidden rounded-cover bg-line"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {src ? (
        <>
          {/* Every screen asks for this same small file, so a cover that glides
              to the book page is already loaded. The sharp one then covers it. */}
          <Image
            src={src}
            alt=""
            fill
            sizes="168px"
            unoptimized={ready}
            loading={large ? "eager" : "lazy"}
            decoding={large ? "sync" : "async"}
            className="object-cover"
          />
          {large && !ready && (
            <Image
              src={src}
              alt=""
              fill
              sizes="280px"
              className="object-cover"
            />
          )}
        </>
      ) : (
        <ClothCover book={book} />
      )}
      {/* Keeps pale title pages apart from the pale background. */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-cover border border-ink/15"
      />
    </span>
  );
}
