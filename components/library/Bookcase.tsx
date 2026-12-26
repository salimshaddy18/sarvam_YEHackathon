import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { Book } from "@/lib/books";
import type { Genre } from "@/lib/books/shared";
import spineColours from "@/lib/books/spines.json";
import { useI18n } from "@/lib/i18n/client";
import type { Language } from "@/lib/i18n/languages";
import styles from "./bookcase.module.css";
import { Cover } from "./Cover";
import { CoverMorph } from "./CoverMorph";

/** The genre with the most books. It has a whole shelf, the others half of one. */
const widest: Genre = "classics";

/** Cloth for books whose cover we have not measured, such as authors' own. */
const cloths = ["#1f4d3a", "#98291f", "#655643", "#3a325a"];

/** A number that is always the same for a book, to vary how it looks. */
const seed = (book: Book) =>
  [...book.slug].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

const colourOf = (book: Book) =>
  (spineColours as Record<string, string>)[book.slug] ??
  cloths[seed(book) % cloths.length];

/** About how wide one letter of a spine title is, in pixels. */
const letter: Record<Language, number> = { en: 8.6, hi: 6, mr: 6, ta: 10 };

/** Books are never all the same height. A long word needs a taller spine. */
function tall(book: Book, language: Language) {
  const word = Math.max(...book.title.split(" ").map((each) => each.length));
  return Math.min(
    212,
    Math.max(162 + (seed(book) % 4) * 8, word * (letter[language] + 1) + 40),
  );
}

/** Longer books are thicker, and a long title needs more lines. */
function thickness(book: Book, language: Language) {
  const lines = Math.ceil(
    (book.title.length * letter[language]) / (tall(book, language) - 32),
  );
  return Math.max(34, 12 + lines * 18, Math.min(54, 28 + book.pages / 28));
}

/** How tall a facing cover is, and the room on a shelf, in pixels. */
const high = 176;
const room = { wide: 1008, half: 488 };

/** A lying book has room for two lines of its title. */
const canLie = (book: Book, language: Language) =>
  book.title.length * letter[language] < (tall(book, language) - 56) * 1.6;

/** Which books face the room on a shelf, which stand, and which lie in a pile. */
function arrange(books: Book[], genre: Genre, language: Language) {
  const wide = genre === widest;
  // A book faces the room only on the shelf of its first genre, so there is
  // just one cover to glide to the book page.
  const own = books.filter((book) => book.genres[0] === genre);
  const guests = books.filter(
    (book) => book.genres[0] !== genre && book.genres.includes(genre),
  );
  // Real covers look better from the front than printed title pages.
  const isPlain = (book: Book) => book.classic?.cover.kind === "titlePage";
  const covers = own
    .toSorted((a, b) => Number(isPlain(a)) - Number(isPlain(b)))
    .slice(0, wide ? 5 : 3);
  // The widest one lies at the bottom.
  const pile = wide
    ? guests
        .filter((book) => canLie(book, language))
        .slice(0, 3)
        .sort((a, b) => tall(a, language) - tall(b, language))
    : [];
  const spines = own.filter((book) => !covers.includes(book));

  let left =
    (wide ? room.wide : room.half) -
    covers.length * 8 -
    (pile.length && 24 + Math.max(...pile.map((book) => tall(book, language))));
  for (const book of spines) left -= thickness(book, language);
  const ratios = covers.reduce(
    (sum, { cover }) => sum + cover.width / cover.height,
    0,
  );
  // Books from other genres fill the space that is left. Their own shelf has
  // them too, so nothing is lost when there is none.
  for (const book of guests) {
    const width = thickness(book, language);
    if (pile.includes(book) || left - ratios * high < width) continue;
    spines.push(book);
    left -= width;
  }
  // Covers shrink a little to fit. A fuller shelf scrolls sideways.
  const height = Math.max(
    150,
    Math.min(high, ratios ? Math.floor(left / ratios) : high),
  );
  return { covers, pile, spines, height };
}

/** A book on a shelf. Tap it and it slides out, then travels to its page. */
function ShelvedBook({
  book,
  facing = false,
  lying = false,
  named,
  onTake,
}: {
  book: Book;
  /** It shows its cover, not its spine. */
  facing?: boolean;
  lying?: boolean;
  /** This copy travels, and the way back from the book page leads to it. */
  named: boolean;
  onTake: () => void;
}) {
  const { language } = useI18n();
  const [out, setOut] = useState(false);
  return (
    <Link
      href={`/book/${book.slug}`}
      prefetch
      transitionTypes={[facing ? "take" : "turn"]}
      onNavigate={() => {
        setOut(true);
        onTake();
      }}
      id={named ? book.slug : undefined}
      aria-label={`${book.title}, ${book.author}`}
      title={facing ? undefined : book.title}
      data-out={out || undefined}
      className={`${styles.book} ${lying ? styles.flat : ""}`}
    >
      {/* React only frees a name when its component goes, hence the key. */}
      <CoverMorph
        key={named ? "named" : "still"}
        slug={book.slug}
        active={named}
        spine={!facing}
      >
        {facing ? (
          <div
            className={styles.cover}
            style={
              {
                "--ratio": book.cover.width / book.cover.height,
              } as CSSProperties
            }
          >
            <Cover book={book} />
          </div>
        ) : (
          <div
            className={`${styles.spine} ${lying ? styles.lying : ""}`}
            data-binding={seed(book) % 3}
            style={
              {
                "--colour": colourOf(book),
                "--thick": `${thickness(book, language)}px`,
                "--tall": `${tall(book, language)}px`,
              } as CSSProperties
            }
          >
            <span className={styles.spineTitle}>{book.title}</span>
          </div>
        )}
      </CoverMorph>
    </Link>
  );
}

/** Every book in a wooden case, with a shelf for each genre. */
export function Bookcase({
  books,
  genres,
  isNamed,
  onTake,
}: {
  books: Book[];
  /** In the order of the shelves. */
  genres: Genre[];
  /** A book can stand on several shelves, but only one copy may travel. */
  isNamed: (book: Book, shelf: Genre) => boolean;
  onTake: (book: Book, shelf: Genre) => void;
}) {
  const { language, messages } = useI18n();
  return (
    <div className={styles.case}>
      {genres.map((genre) => {
        const { covers, pile, spines, height } = arrange(
          books,
          genre,
          language,
        );
        const shelved = (book: Book) => ({
          book,
          named: isNamed(book, genre),
          onTake: () => onTake(book, genre),
        });
        return (
          <section
            key={genre}
            aria-labelledby={`shelf-${genre}`}
            className={`${styles.shelf} ${genre === widest ? styles.wide : ""}`}
          >
            <ul
              className={styles.books}
              style={{ "--cover": `${height}px` } as CSSProperties}
            >
              {spines.map((book) => (
                <li key={book.slug} className={styles.spineItem}>
                  <ShelvedBook {...shelved(book)} />
                </li>
              ))}
              {pile.length > 0 && (
                <li className={styles.pileItem}>
                  <ul>
                    {pile.map((book) => (
                      <li key={book.slug}>
                        <ShelvedBook {...shelved(book)} lying />
                      </li>
                    ))}
                  </ul>
                </li>
              )}
              {covers.map((book) => (
                <li key={book.slug} className={styles.coverItem}>
                  <ShelvedBook {...shelved(book)} facing />
                </li>
              ))}
            </ul>
            <div className={styles.board}>
              <h2 id={`shelf-${genre}`} className={styles.label}>
                {messages.genres[genre]}
              </h2>
            </div>
          </section>
        );
      })}
    </div>
  );
}
