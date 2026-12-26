import { Cover } from "@/components/library/Cover";
import { getBooks } from "@/lib/books";
import { getLanguage, getMessages } from "@/lib/i18n/server";

const shown = [
  "gitanjali",
  "sherlock-holmes",
  "alice-in-wonderland",
  "jungle-book",
  "time-machine",
];
const tilts = ["-rotate-8", "-rotate-4", "", "rotate-4", "rotate-8"];

/** A few covers from the Library, fanned out like a hand of cards. */
export async function Covers() {
  const books = getBooks(await getLanguage(), await getMessages());
  return (
    <div aria-hidden className="rise flex items-center justify-center">
      {shown.map((slug, index) => {
        const book = books.find((other) => other.slug === slug);
        return (
          book && (
            <div
              key={slug}
              className={`-mx-1 w-18 lg:w-28 ${tilts[index]} ${index % 4 ? "" : "translate-y-2"}`}
            >
              <Cover book={book} />
            </div>
          )
        );
      })}
    </div>
  );
}
