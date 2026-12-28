import { memo } from "react";
import { Bookmark } from "@/components/habit/Bookmark";
import styles from "./reader.module.css";

const rows = Array.from({ length: 8 }, (_, row) => String(row));

/**
 * A bookmark in the page, woven like the one in Profile but in the colours of
 * this book alone. It hangs in the margin, so it never covers the text, and is
 * part of the paper: it turns with the page.
 */
export const Ribbon = memo(function Ribbon({
  book,
  screen,
  marked,
  peeking,
}: {
  book: string;
  screen: number;
  marked: boolean;
  /** Only its end shows, ready to be pulled down. */
  peeking: boolean;
}) {
  return (
    <div
      aria-hidden
      data-ribbon={screen}
      data-marked={marked || undefined}
      data-peeking={peeking || undefined}
      className={styles.ribbon}
      style={{ left: `${screen * 100}%` }}
    >
      <div>
        <Bookmark
          days={rows.map((day) => ({
            day,
            minutes: 60,
            books: [book],
            seconds: [3600],
          }))}
          dates={rows}
          today=""
          label=""
        />
      </div>
    </div>
  );
});
