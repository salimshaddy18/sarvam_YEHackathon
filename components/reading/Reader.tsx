"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { deleteAudio } from "./audio";
import { Button } from "@/components/ui/Button";
import { BookSheet } from "./BookSheet";
import { LineSheet } from "./LineSheet";
import { ListenButton } from "./ListenButton";
import { NotesSheet } from "./NotesSheet";
import { PageText } from "./PageText";
import { Sheet } from "./Sheet";
import styles from "./reader.module.css";
import { anchorKey, sampleComments, type Anchor, type Book } from "./sample-book";
import { useReading } from "./storage";
import { VoiceNotes } from "./VoiceNotes";

/** How far a finger has to travel to turn the page. */
const swipeDistance = 64;

export function Reader({ book }: { book: Book }) {
  const [reading, save] = useReading(book.id);
  const [selected, setSelected] = useState<{
    anchor: Anchor;
    quote: string;
  } | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [turn, setTurn] = useState("");
  const [failed, setFailed] = useState(false);
  const [drag, setDrag] = useState(0);
  // Glide back into place only when a drag did not turn the page.
  const [settling, setSettling] = useState(false);
  const [panel, setPanel] = useState<"notes" | "book" | "view" | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  if (!reading) return <ReaderPlaceholder />;

  const total = book.pages.length;
  const number = Math.min(Math.max(reading.page, 1), total);
  const page = book.pages[number - 1];

  const all = [...sampleComments, ...reading.comments];
  const visible = reading.showComments ? all : reading.comments;
  const counts: Record<string, number> = {};
  for (const comment of [...visible, ...reading.voiceNotes]) {
    const key = anchorKey(comment);
    counts[key] = (counts[key] ?? 0) + 1;
  }

  const update: typeof save = (change) => {
    const saved = save(change);
    setFailed(!saved);
    return saved;
  };

  const goTo = (next: number) => {
    if (next < 1 || next > total) return;
    setTurn(next > number ? styles.fromRight : styles.fromLeft);
    setFresh(null);
    update(() => ({ page: next }));
    window.scrollTo({ top: 0 });
  };

  const endDrag = (turned = false) => {
    setSettling(!turned);
    start.current = null;
    setDrag(0);
  };

  const key = selected ? anchorKey(selected.anchor) : "";

  return (
    <div
      className={`paper page flex min-h-dvh flex-col ${reading.plain ? "plain" : ""}`}
    >
      <header className="mx-auto flex w-full max-w-[640px] flex-wrap items-center gap-2 px-6 pt-4">
        <Link
          href="/library"
          className="mr-auto flex min-h-12 items-center font-medium text-accent"
        >
          Library
        </Link>
        <HeaderButton onClick={() => setPanel("notes")}>Notes</HeaderButton>
        <HeaderButton onClick={() => setPanel("book")}>
          {reading.liked ? "Liked" : "Review"}
        </HeaderButton>
        <HeaderButton onClick={() => setPanel("view")}>View</HeaderButton>
      </header>

      <main
        className="mx-auto w-full max-w-[65ch] flex-1 touch-pan-y overflow-x-clip px-6 py-8"
        onPointerDown={(event) => {
          swiped.current = false;
          if (event.pointerType === "mouse") return;
          start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          if (!start.current) return;
          const x = event.clientX - start.current.x;
          const y = event.clientY - start.current.y;
          if (Math.abs(x) > 8 && Math.abs(x) > Math.abs(y)) {
            swiped.current = true;
            // Resist when there is no page to turn to.
            const edge =
              (x > 0 && number === 1) || (x < 0 && number === total);
            setSettling(false);
            setDrag(edge ? x / 4 : x);
          }
        }}
        onPointerUp={(event) => {
          let turned = false;
          if (start.current && swiped.current) {
            const x = event.clientX - start.current.x;
            const next =
              number + (x <= -swipeDistance ? 1 : x >= swipeDistance ? -1 : 0);
            turned = next !== number && next >= 1 && next <= total;
            if (turned) goTo(next);
          }
          endDrag(turned);
        }}
        onPointerCancel={() => endDrag()}
        onClickCapture={(event) => {
          // A swipe must not also open the line under the finger.
          if (swiped.current) event.stopPropagation();
          swiped.current = false;
        }}
      >
        <div
          className={
            settling ? "transition-transform duration-(--base) ease-glide" : ""
          }
          style={{ transform: `translateX(${drag}px)` }}
        >
          <div key={number} className={turn}>
            {number === 1 && (
              <div className="mb-8 text-center">
                <p className="text-sm text-muted">{book.title}</p>
                <p className="text-sm text-muted">{book.author}</p>
                <h1 className="mt-4 font-serif text-title font-medium">
                  {book.chapter}
                </h1>
                <div
                  aria-hidden
                  className="mx-auto mt-4 w-16 border-t-[3px] border-double border-muted"
                />
              </div>
            )}
            {number !== 1 && <h1 className="sr-only">{book.title}</h1>}
            <PageText
              page={page.number}
              paragraphs={page.paragraphs}
              highlights={reading.highlights}
              counts={counts}
              fresh={fresh}
              onSelect={(anchor, quote) => setSelected({ anchor, quote })}
            />
          </div>
        </div>
      </main>

      <p role="status" className="px-6 text-center text-sm text-danger">
        {failed &&
          "Your change could not be saved. Check your browser storage and try again."}
      </p>

      <div className="px-6">
        <ListenButton key={number} paragraphs={page.paragraphs} />
      </div>

      <nav
        aria-label="Pages"
        className="mx-auto grid w-full max-w-[640px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 pb-6"
      >
        <Button
          variant="quiet"
          disabled={number === 1}
          onClick={() => goTo(number - 1)}
        >
          Previous
        </Button>
        <p className="text-center text-sm text-muted">
          {number} of {total}
        </p>
        <Button
          variant="quiet"
          disabled={number === total}
          onClick={() => goTo(number + 1)}
        >
          Next
        </Button>
      </nav>

      {panel === "notes" && (
        <NotesSheet
          page={number}
          notes={reading.notes}
          onAdd={(text) =>
            update((now) => ({
              notes: [
                ...now.notes,
                { id: `${Date.now()}`, page: number, text },
              ],
            }))
          }
          onDelete={(id) =>
            update((now) => ({
              notes: now.notes.filter((note) => note.id !== id),
            }))
          }
          onOpen={goTo}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === "book" && (
        <BookSheet
          title={book.title}
          liked={reading.liked}
          review={reading.review}
          onLike={() => update((now) => ({ liked: !now.liked }))}
          onReview={(review) => update(() => ({ review }))}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === "view" && (
        <Sheet label="View" onClose={() => setPanel(null)}>
          {(close) => (
            <div className="grid gap-2">
              <Toggle
                label="Comments"
                on={reading.showComments}
                onClick={() =>
                  update((now) => ({ showComments: !now.showComments }))
                }
              />
              <Toggle
                label="Plain page"
                on={reading.plain}
                onClick={() => update((now) => ({ plain: !now.plain }))}
              />
              <Button type="button" onClick={close}>
                Done
              </Button>
            </div>
          )}
        </Sheet>
      )}

      {selected && (
        <LineSheet
          key={key}
          quote={selected.quote}
          highlighted={reading.highlights.includes(key)}
          comments={visible.filter((comment) => anchorKey(comment) === key)}
          onHighlight={() => {
            const adding = !reading.highlights.includes(key);
            setFresh(adding ? key : null);
            update((now) => ({
              highlights: adding
                ? [...now.highlights, key]
                : now.highlights.filter((other) => other !== key),
            }));
          }}
          onComment={(text) =>
            update((now) => ({
              comments: [
                ...now.comments,
                {
                  ...selected.anchor,
                  id: `${Date.now()}`,
                  name: "You",
                  text,
                },
              ],
            }))
          }
          onDelete={(id) =>
            update((now) => ({
              comments: now.comments.filter((comment) => comment.id !== id),
            }))
          }
          onClose={() => setSelected(null)}
        >
          <VoiceNotes
            notes={reading.voiceNotes.filter((note) => anchorKey(note) === key)}
            onAdd={(note) =>
              update((now) => ({
                voiceNotes: [
                  ...now.voiceNotes,
                  { ...selected.anchor, ...note },
                ],
              }))
            }
            onTranscript={(id, transcript) =>
              update((now) => ({
                voiceNotes: now.voiceNotes.map((note) =>
                  note.id === id ? { ...note, transcript } : note,
                ),
              }))
            }
            onDelete={(id) => {
              update((now) => ({
                voiceNotes: now.voiceNotes.filter((note) => note.id !== id),
              }));
              deleteAudio(id).catch(() => {});
            }}
          />
        </LineSheet>
      )}
    </div>
  );
}

function Toggle({
  label,
  on,
  onClick,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="quiet"
      type="button"
      aria-pressed={on}
      onClick={onClick}
    >
      {label}: {on ? "on" : "off"}
    </Button>
  );
}

function HeaderButton({
  children,
  onClick,
}: {
  children: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="quiet"
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className="!px-4 text-sm"
    >
      {children}
    </Button>
  );
}

/** Grey shapes where the text will be. */
export function ReaderPlaceholder() {
  return (
    <div
      role="status"
      aria-label="Opening your book"
      className="mx-auto grid max-w-[65ch] gap-4 px-6 py-24"
    >
      {[1, 2, 3, 4, 5, 6].map((line) => (
        <div key={line} className="h-4 rounded-control bg-line" />
      ))}
    </div>
  );
}
