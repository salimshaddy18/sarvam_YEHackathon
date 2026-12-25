"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "./Sheet";
import type { Note } from "./storage";

type Props = {
  page: number;
  notes: Note[];
  onAdd: (text: string) => boolean;
  onDelete: (id: string) => void;
  onOpen: (page: number) => void;
  onClose: () => void;
};

/** Private notes. Each one remembers its page and takes you back to it. */
export function NotesSheet({
  page,
  notes,
  onAdd,
  onDelete,
  onOpen,
  onClose,
}: Props) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const sorted = [...notes].sort((a, b) => a.page - b.page);

  return (
    <Sheet label="Notes" onClose={onClose}>
      {(close) => (
        <>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-section font-medium">Notes</h2>
            <Button variant="quiet" type="button" onClick={close}>
              Close
            </Button>
          </div>

          <form
            className="mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft.trim();
              if (!text) return setError("Write something first.");
              if (!onAdd(text))
                return setError(
                  "Your note could not be saved. Free some browser storage and try again.",
                );
              setDraft("");
              setError("");
            }}
          >
            <label htmlFor="note" className="text-sm font-medium">
              Note on page {page}
            </label>
            <textarea
              id="note"
              rows={2}
              maxLength={1000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-describedby="note-error"
              className="mt-1 w-full rounded-control border border-muted bg-surface px-4 py-2"
            />
            <p id="note-error" role="status" className="text-sm text-danger">
              {error}
            </p>
            <Button className="mt-2 w-full">Save note</Button>
          </form>

          {sorted.length === 0 ? (
            <p className="mt-6 text-muted">
              No notes yet. Only you can see the ones you write.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {sorted.map((note) => (
                <li key={note.id} className="rise flex items-start gap-4 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpen(note.page);
                      close();
                    }}
                    className="min-h-12 min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <span className="block text-sm font-medium text-accent">
                      Page {note.page}
                    </span>
                    <span className="block break-words">{note.text}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(note.id)}
                    className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Sheet>
  );
}
