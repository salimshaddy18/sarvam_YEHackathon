"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import type { Note } from "./storage";

type Props = {
  page: number;
  pageOf: (paragraph: number) => number;
  notes: Note[];
  onAdd: (text: string) => boolean;
  onDelete: (id: string) => void;
  onOpen: (paragraph: number) => void;
};

/** Private notes. Each one remembers its place and takes you back to it. */
export function NotesSheet({
  page,
  pageOf,
  notes,
  onAdd,
  onDelete,
  onOpen,
}: Props) {
  const { messages } = useI18n();
  const t = messages.marks;
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const sorted = [...notes].sort((a, b) => a.paragraph - b.paragraph);

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) return setError(t.writeFirst);
          if (!onAdd(text)) return setError(t.notSaved);
          setDraft("");
          setError("");
        }}
      >
        <label htmlFor="note" className="text-sm font-medium">
          {fill(t.noteOnPage, { page })}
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
        <Button className="mt-2 w-full">{t.saveNote}</Button>
      </form>

      {sorted.length === 0 ? (
        <p className="mt-6 text-muted">{t.noNotes}</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {sorted.map((note) => (
            <li key={note.id} className="rise flex items-start gap-4 py-2">
              <button
                type="button"
                onClick={() => onOpen(note.paragraph)}
                className="min-h-12 min-w-0 flex-1 cursor-pointer text-left"
              >
                <span className="block text-sm font-medium text-accent">
                  {fill(t.page, { page: pageOf(note.paragraph) })}
                </span>
                <span className="block break-words">{note.text}</span>
              </button>
              <ConfirmButton
                label={t.delete}
                text={t.deleteAsk}
                keep={t.keep}
                onYes={() => onDelete(note.id)}
                className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
