"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  publishBook,
  type PublishError,
} from "@/app/(app)/author/desk/actions";
import { Cover } from "@/components/library/Cover";
import { Button, buttonStyle } from "@/components/ui/Button";
import { useStored } from "@/components/reading/storage";
import { TextField } from "@/components/ui/TextField";
import { genres, longestText } from "@/lib/books/shared";
import { splitText } from "@/lib/books/split";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill, languages } from "@/lib/i18n/languages";

type Picture = { file: Blob; url: string; width: number; height: number };

/** Makes a photo small, and crops it if it is not shaped like a book. */
async function toCover(file: File): Promise<Picture> {
  const image = await createImageBitmap(file);
  const ratio = Math.min(0.85, Math.max(0.55, image.width / image.height));
  const width = Math.min(image.width, image.height * ratio);
  const height = width / ratio;
  const scale = Math.min(1, 960 / height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas
    .getContext("2d")!
    .drawImage(
      image,
      (image.width - width) / 2,
      (image.height - height) / 2,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  image.close();
  const small = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/jpeg", 0.85),
  );
  if (!small) throw new Error("No picture");
  return {
    file: small,
    url: URL.createObjectURL(small),
    width: canvas.width,
    height: canvas.height,
  };
}

const area = (failed: boolean) =>
  `mt-1 w-full rounded-control border bg-surface px-4 py-3 ${failed ? "border-danger" : "border-muted"}`;
const choice =
  "flex min-h-11 cursor-pointer items-center rounded-control border border-line px-4 text-sm font-medium text-muted hover:border-muted has-checked:border-accent has-checked:bg-surface has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent";
const picker = `relative has-focus-visible:outline-2 has-focus-visible:outline-accent ${buttonStyle("quiet")}`;

const noDraft = {
  title: "",
  blurb: "",
  text: "",
  /** Who wrote it, when the admin adds a book for someone else. */
  credit: "",
  genre: genres[0] as string,
  /** Empty for the language of the app. */
  language: "",
};
type Draft = typeof noDraft;

/** Keeps what they write in this browser until it is published. */
export function PublishForm({
  author,
  username,
  forOthers = false,
}: {
  author: string;
  username: string;
  /** For the admin: asks who wrote the book. */
  forOthers?: boolean;
}) {
  const [draft, save] = useStored(`bookedin:draft:${username}`, noDraft);
  // The browser has it a moment after the page.
  return (
    draft && (
      <Form author={author} draft={draft} save={save} forOthers={forOthers} />
    )
  );
}

function Form({
  author,
  draft,
  save,
  forOthers,
}: {
  author: string;
  draft: Draft;
  save: (change: () => Partial<Draft>) => boolean;
  forOthers: boolean;
}) {
  const { language, messages } = useI18n();
  const t = messages.author;
  const router = useRouter();
  // Later changes are already in the fields.
  const [first] = useState(draft);
  const [title, setTitle] = useState(first.title);
  const [credit, setCredit] = useState(first.credit ?? "");
  const [text, setText] = useState(first.text);
  const [kept, setKept] = useState(
    Boolean(first.title || first.blurb || first.text),
  );
  const [picture, setPicture] = useState<Picture | null>(null);
  const [error, setError] = useState<PublishError | null>(null);
  const [publishing, startPublishing] = useTransition();

  // Counting a whole novel takes a moment, so typing goes first.
  const settled = useDeferredValue(text);
  const book = useMemo(
    () => (settled.length > longestText ? null : splitText(settled, "–")),
    [settled],
  );

  useEffect(
    () => () => {
      if (picture) URL.revokeObjectURL(picture.url);
    },
    [picture],
  );

  const form = useRef<HTMLFormElement>(null);
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const published = useRef(false);

  /** Writes the draft down once they pause, or at once when they leave. */
  const keep = useCallback(() => {
    clearTimeout(waiting.current);
    waiting.current = undefined;
    if (!form.current || published.current) return;
    const data = new FormData(form.current);
    const now = (name: string) => String(data.get(name) ?? "");
    setKept(
      save(() => ({
        title: now("title"),
        blurb: now("blurb"),
        credit: now("credit"),
        genre: now("genre"),
        language: now("language"),
        text: now("text"),
      })),
    );
  }, [save]);
  const keepSoon = () => {
    clearTimeout(waiting.current);
    waiting.current = setTimeout(keep, 600);
  };
  useLayoutEffect(() => {
    const leaving = () => {
      if (waiting.current) keep();
    };
    window.addEventListener("pagehide", leaving);
    return () => {
      window.removeEventListener("pagehide", leaving);
      leaving();
    };
  }, [keep]);

  const say = (name: PublishError) =>
    fill(t.errors[name], {
      count: new Intl.NumberFormat(localeOf(language)).format(longestText),
    });
  const problem = (...names: PublishError[]) =>
    error && names.includes(error) ? (
      <p role="alert" className="mt-1 text-sm text-danger">
        {say(error)}
      </p>
    ) : null;

  function fail(name: PublishError) {
    setError(name);
    const field = {
      title: "title",
      blurb: "blurb",
      text: "text",
      long: "text",
      rights: "rights",
    }[name as string];
    if (field) document.getElementById(field)?.focus();
  }

  function submit(form: FormData) {
    const empty = (name: string) => !String(form.get(name) ?? "").trim();
    if (empty("title")) return fail("title");
    if (empty("blurb")) return fail("blurb");
    if (!text.trim()) return fail("text");
    if (text.length > longestText) return fail("long");
    if (!form.has("rights")) return fail("rights");
    form.set("text", text);
    if (picture) {
      form.set("cover", picture.file, "cover.jpg");
      form.set("coverWidth", String(picture.width));
      form.set("coverHeight", String(picture.height));
    }
    setError(null);
    startPublishing(async () => {
      const result = await publishBook(form).catch(() => ({
        error: "failed" as const,
      }));
      if ("error" in result) return fail(result.error);
      published.current = true;
      save(() => noDraft);
      router.push(`/book/${result.slug}`);
    });
  }

  return (
    <form
      ref={form}
      noValidate
      onChange={keepSoon}
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
      className="mt-8 grid gap-12 lg:grid-cols-[1fr_240px]"
    >
      <div className="grid min-w-0 gap-6">
        <TextField
          name="title"
          label={t.bookTitle}
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={error === "title" ? say("title") : undefined}
        />
        {forOthers && (
          <TextField
            name="credit"
            label={messages.admin.credit}
            hint={messages.admin.creditHint}
            maxLength={120}
            value={credit}
            onChange={(event) => setCredit(event.target.value)}
          />
        )}
        <div>
          <label htmlFor="blurb" className="text-sm font-medium">
            {t.blurb}
          </label>
          <textarea
            id="blurb"
            name="blurb"
            defaultValue={first.blurb}
            rows={3}
            maxLength={600}
            aria-describedby="blurb-hint"
            aria-invalid={error === "blurb" || undefined}
            className={area(error === "blurb")}
          />
          <p id="blurb-hint" className="text-sm text-muted">
            {t.blurbHint}
          </p>
          {problem("blurb")}
        </div>
        <fieldset>
          <legend className="text-sm font-medium">{t.shelf}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {genres.map((genre) => (
              <label key={genre} className={choice}>
                <input
                  type="radio"
                  name="genre"
                  value={genre}
                  defaultChecked={genre === first.genre}
                  className="sr-only"
                />
                {messages.genres[genre]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">{t.language}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {Object.entries(languages).map(([code, name]) => (
              <label key={code} className={choice}>
                <input
                  type="radio"
                  name="language"
                  value={code}
                  defaultChecked={code === (first.language || language)}
                  className="sr-only"
                />
                <span lang={code}>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="text" className="text-sm font-medium">
            {t.text}
          </label>
          <p id="text-hint" className="mt-1 text-sm text-muted">
            {t.textHint}
          </p>
          <textarea
            id="text"
            name="text"
            rows={14}
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-describedby="text-hint text-count"
            aria-invalid={error === "text" || error === "long" || undefined}
            className={`font-serif ${area(error === "text" || error === "long")}`}
          />
          {problem("text", "long", "file")}
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <label className={picker}>
              {t.chooseFile}
              <input
                type="file"
                accept=".txt,text/plain"
                className="sr-only"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  try {
                    // Four bytes at most for each letter.
                    if (file.size > longestText * 4) return fail("long");
                    const read = new TextDecoder("utf-8", { fatal: true });
                    setText(read.decode(await file.arrayBuffer()));
                    keepSoon();
                    setError(null);
                  } catch {
                    fail("file");
                  }
                }}
              />
            </label>
            <p id="text-count" className="text-sm text-muted">
              {book && book.pages.length > 0
                ? fill(t.counted, {
                    chapters: book.chapters.length,
                    pages: book.pages.length,
                  })
                : ""}
            </p>
          </div>
          <p className="mt-4 text-sm text-muted">{t.lasting}</p>
          <p role="status" className="mt-1 text-sm text-muted">
            {kept && t.draft}
          </p>
        </div>
      </div>

      <div className="lg:row-span-2">
        <p className="text-sm font-medium">{t.cover}</p>
        <div className="mt-2 w-40 lg:w-full">
          <Cover
            book={{
              slug: "own-cover",
              title: title || t.bookTitle,
              author: (forOthers && credit.trim()) || author,
              cover: picture
                ? { src: picture.url, ...picture }
                : { src: null, width: 600, height: 900 },
            }}
          />
        </div>
        <p className="mt-2 text-sm text-muted">{t.coverHint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className={picker}>
            {t.chooseCover}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  setPicture(await toCover(file));
                  setError(null);
                } catch {
                  fail("picture");
                }
              }}
            />
          </label>
          {picture && (
            <button
              type="button"
              onClick={() => setPicture(null)}
              className="min-h-12 cursor-pointer px-2 text-sm font-medium text-danger"
            >
              {t.removeCover}
            </button>
          )}
        </div>
        {problem("picture")}
      </div>

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            id="rights"
            type="checkbox"
            name="rights"
            className="size-5 shrink-0 accent-accent"
          />
          {t.rights}
        </label>
        {problem("rights")}
        {problem("failed", "many")}
        <Button disabled={publishing} className="mt-4 w-full sm:w-auto">
          {publishing ? t.publishing : t.publishNow}
        </Button>
      </div>
    </form>
  );
}
