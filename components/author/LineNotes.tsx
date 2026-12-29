import { Player } from "@/components/reading/Player";
import type { LineNote } from "@/lib/books/feedback";
import { fill, type Language } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { formatDay } from "./ReviewList";

/** Comments and voice notes, each under the line of the book it is about. */
export function LineNotes({
  notes,
  books,
  showTitles = false,
  t,
  language,
}: {
  notes: LineNote[];
  /** The name and language of each book, by slug. */
  books: Record<string, { title: string; textLanguage: Language }>;
  showTitles?: boolean;
  t: Messages["author"];
  language: Language;
}) {
  return (
    <ul className="mt-4 divide-y divide-line">
      {notes.map((note) => (
        <li key={note.id} className="py-4">
          <blockquote
            lang={books[note.book]?.textLanguage}
            className="line-clamp-3 border-l-2 border-line pl-4 font-serif text-muted"
          >
            {note.quote}
          </blockquote>
          <p className="mt-3 text-sm text-muted">
            <span className="font-medium text-ink">{note.by.name}</span>
            {" · "}
            {[
              showTitles && books[note.book]?.title,
              fill(t.onPage, { page: note.page }),
              formatDay(note.at, language),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {note.seconds !== null && (
            <div className="mt-2">
              <p className="text-sm text-muted">
                {fill(t.voice, { seconds: note.seconds })}
              </p>
              <Player id={note.id} writer={note.by.id} seconds={note.seconds} />
            </div>
          )}
          {note.text && <p className="mt-1 break-words">{note.text}</p>}
        </li>
      ))}
    </ul>
  );
}
