"use client";

import { useState, useTransition } from "react";
import {
  blockPerson,
  deleteBook,
  deletePerson,
  editBook,
  hideBook,
  removeWords,
} from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Select } from "@/components/ui/Select";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { genres, type Genre } from "@/lib/books/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

const row = "mt-1 flex flex-wrap items-center gap-x-6";
const link =
  "min-h-11 cursor-pointer text-sm font-medium text-accent disabled:opacity-60";

/** For what can be undone with one more tap, so it does not ask first. */
function Switch({
  label,
  onTap,
}: {
  label: string;
  onTap: () => Promise<boolean>;
}) {
  const { author } = useI18n().messages;
  const [failed, setFailed] = useState(false);
  const [working, start] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={working}
        onClick={() =>
          start(async () => setFailed(!(await onTap().catch(() => false))))
        }
        className={link}
      >
        {label}
      </button>
      {failed && (
        <span role="alert" className="text-sm text-danger">
          {author.notSaved}
        </span>
      )}
    </>
  );
}

export function PersonActions({
  id,
  name,
  blocked,
}: {
  id: string;
  name: string;
  blocked: boolean;
}) {
  const t = useI18n().messages.admin;
  return (
    <div className={row}>
      {blocked ? (
        <Switch label={t.unblock} onTap={() => blockPerson(id, false)} />
      ) : (
        <ConfirmButton
          label={t.block}
          text={fill(t.blockAsk, { name })}
          keep={t.cancel}
          onYes={() => blockPerson(id, true)}
        />
      )}
      <ConfirmButton
        label={t.deletePerson}
        text={fill(t.deletePersonAsk, { name })}
        keep={t.cancel}
        onYes={() => deletePerson(id)}
      />
    </div>
  );
}

export type Editable = {
  slug: string;
  title: string;
  credit: string;
  blurb: string;
  genre: Genre;
};

export function BookActions({
  slug,
  hidden,
  book,
}: {
  slug: string;
  hidden: boolean;
  /** Only for books people published. Our classics cannot be changed here. */
  book?: Editable;
}) {
  const { admin: t, author } = useI18n().messages;
  return (
    <div className={row}>
      <Switch
        label={hidden ? t.show : t.hide}
        onTap={() => hideBook(slug, !hidden)}
      />
      {book && (
        <>
          <EditBook book={book} />
          <ConfirmButton
            label={author.takeDown}
            text={fill(author.takeDownAsk, { title: book.title })}
            keep={author.keep}
            onYes={() => deleteBook(slug)}
          />
        </>
      )}
    </div>
  );
}

function EditBook({ book }: { book: Editable }) {
  const { admin: t, author, genres: names, reader } = useI18n().messages;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={link}>
        {t.edit}
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.edit}
        closeLabel={reader.closeSheet}
      >
        {/* Opened anew each time, so it starts from what is saved. */}
        {open && (
          <EditForm
            book={book}
            labels={{ ...author, credit: t.credit, creditHint: t.creditHint }}
            genreNames={names}
            onDone={() => setOpen(false)}
          />
        )}
      </Sheet>
    </>
  );
}

function EditForm({
  book,
  labels,
  genreNames,
  onDone,
}: {
  book: Editable;
  labels: Record<
    | "bookTitle"
    | "credit"
    | "creditHint"
    | "blurb"
    | "shelf"
    | "save"
    | "notSaved",
    string
  >;
  genreNames: Record<Genre, string>;
  onDone: () => void;
}) {
  const [genre, setGenre] = useState<string>(book.genre);
  const [failed, setFailed] = useState(false);
  const [saving, start] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        form.set("genre", genre);
        start(async () => {
          const saved = await editBook(book.slug, form).catch(() => false);
          setFailed(!saved);
          if (saved) onDone();
        });
      }}
      className="grid gap-6 text-left"
    >
      <TextField
        name="title"
        label={labels.bookTitle}
        defaultValue={book.title}
        maxLength={120}
        required
      />
      <TextField
        name="credit"
        label={labels.credit}
        hint={labels.creditHint}
        defaultValue={book.credit}
        maxLength={120}
      />
      <div>
        <label htmlFor="edit-blurb" className="text-sm font-medium">
          {labels.blurb}
        </label>
        <textarea
          id="edit-blurb"
          name="blurb"
          defaultValue={book.blurb}
          rows={4}
          maxLength={600}
          required
          className="mt-1 w-full rounded-control border border-muted bg-surface px-4 py-3"
        />
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">{labels.shelf}</p>
        <Select
          label={labels.shelf}
          value={genre}
          options={genres.map((value) => ({ value, label: genreNames[value] }))}
          onChange={setGenre}
          className="w-full"
        />
      </div>
      {failed && (
        <p role="alert" className="text-danger">
          {labels.notSaved}
        </p>
      )}
      <Button disabled={saving}>{labels.save}</Button>
    </form>
  );
}

export function RemoveWords({
  kind,
  id,
  writer,
}: {
  kind: string;
  id: string;
  writer: string;
}) {
  const t = useI18n().messages.admin;
  return (
    <ConfirmButton
      label={t.remove}
      text={t.removeAsk}
      keep={t.cancel}
      onYes={() => removeWords(kind, id, writer)}
    />
  );
}
