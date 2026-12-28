"use client";

import { FileText, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useMemo,
  useRef,
  useState,
  useTransition,
  type DragEvent,
} from "react";
import {
  addBook,
  findChapters,
  lookUpWriter,
  recognise,
  type AddError,
  type FoundWriter,
} from "@/app/(app)/library/add/actions";
import { Button, buttonStyle } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TextField } from "@/components/ui/TextField";
import { genres, type Genre } from "@/lib/books/shared";
import { splitText } from "@/lib/books/split";
import { useI18n } from "@/lib/i18n/client";
import {
  fill,
  isLanguage,
  languages,
  type Language,
} from "@/lib/i18n/languages";
import {
  markChapters,
  numberedLines,
  shortLines,
  withWords,
} from "@/lib/import/chapters";
import { withoutTitlePage } from "@/lib/import/pages";
import { picturesOf } from "@/lib/import/pdf";
import {
  FileError,
  OnlyPictures,
  readBookFile,
  type ReadBook,
} from "@/lib/import/read-file";
import { mostScanned, scanToText, type Block } from "@/lib/import/scan";
import { Cover } from "./Cover";

type Step =
  "choose" | "reading" | "scan" | "scanning" | "recognising" | "check";
/** A PDF whose pages are pictures, and what Sarvam has read of it so far. */
type Scan = { file: File; pages: number; read: Map<number, Block[]> };
type Draft = {
  title: string;
  author: string;
  genre: Genre;
  language: Language;
  blurb: string;
};

const choice =
  "flex min-h-11 cursor-pointer items-center rounded-control border border-line px-4 text-sm font-medium text-muted hover:border-muted has-checked:border-accent has-checked:bg-surface has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent";

/** So many pages are read at the same time. */
const together = 4;

async function readPage(picture: Blob, language: Language): Promise<Block[]> {
  const body = new FormData();
  body.set("page", picture, "page.jpg");
  body.set("language", language);
  const response = await fetch("/api/scanned-page", { method: "POST", body });
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(answer.problem);
  return answer.blocks;
}

/** What most of the letters say, for when Sarvam does not answer. */
function guessLanguage(text: string, own: Language): Language {
  const count = (letters: RegExp) => text.match(letters)?.length ?? 0;
  const found = (
    [
      ["en", /[a-z]/gi],
      ["hi", /\p{Script=Devanagari}/gu],
      ["ta", /\p{Script=Tamil}/gu],
      ["bn", /\p{Script=Bengali}/gu],
      ["te", /\p{Script=Telugu}/gu],
      ["gu", /\p{Script=Gujarati}/gu],
      ["kn", /\p{Script=Kannada}/gu],
      ["ml", /\p{Script=Malayalam}/gu],
      ["pa", /\p{Script=Gurmukhi}/gu],
    ] as const
  )
    .map(([language, letters]) => ({ language, count: count(letters) }))
    .reduce((most, next) => (next.count > most.count ? next : most)).language;
  return found === "hi" && own === "mr" ? "mr" : found;
}

/**
 * Turns a file into a book: reads it here, asks Sarvam what it is, and lets
 * you check everything before it goes on your shelf.
 */
export function AddBook() {
  const { language, messages } = useI18n();
  const t = messages.addBook;
  const router = useRouter();
  const [step, setStep] = useState<Step>("choose");
  const [done, setDone] = useState(0);
  const [error, setError] = useState<AddError | null>(null);
  const [over, setOver] = useState(false);
  const [scan, setScan] = useState<Scan | null>(null);
  const [scanLanguage, setScanLanguage] = useState<Language>(language);
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [writer, setWriter] = useState<FoundWriter | null>(null);
  const [searching, setSearching] = useState(false);
  const [mine, setMine] = useState(false);
  const [saving, startSaving] = useTransition();
  /** The name we last looked for, so an old answer never replaces a new one. */
  const wanted = useRef("");

  const book = useMemo(() => (text ? splitText(text, "–") : null), [text]);
  const change = (next: Partial<Draft>) =>
    setDraft((now) => now && { ...now, ...next });

  async function findAuthor(name: string, title: string) {
    wanted.current = name;
    setWriter(null);
    if (!name.trim()) return setSearching(false);
    setSearching(true);
    const found = await lookUpWriter(name, title).catch(() => null);
    if (wanted.current !== name) return;
    setWriter(found);
    setSearching(false);
  }

  async function open(file: File) {
    setError(null);
    setDone(0);
    setStep("reading");
    try {
      await identify(await readBookFile(file, setDone), file.name, language);
    } catch (problem) {
      if (problem instanceof OnlyPictures) {
        setScan({ file, pages: problem.pages, read: new Map() });
        return setStep("scan");
      }
      setError(problem instanceof FileError ? problem.problem : "file");
      setStep("choose");
    }
  }

  /** Lets Sarvam read the pages that it has not read yet. */
  async function readPages({ file, pages, read }: Scan) {
    setError(null);
    setDone(read.size);
    setStep("scanning");
    const total = Math.min(pages, mostScanned);
    const numbers = Array.from({ length: total }, (_, i) => i + 1);
    let problem: AddError | null = null;
    const waiting = new Set<Promise<void>>();
    try {
      const left = numbers.filter((number) => !read.has(number));
      for await (const { number, picture } of picturesOf(file, left)) {
        const page = readPage(picture, scanLanguage)
          .then((blocks) => {
            read.set(number, blocks);
            setDone(read.size);
          })
          .catch((error: Error) => {
            problem = error.message === "enough" ? "enough" : "unread";
          })
          .finally(() => waiting.delete(page));
        waiting.add(page);
        if (waiting.size >= together) await Promise.race(waiting);
        // Nobody should pay for more pages when something is wrong.
        if (problem) break;
      }
    } catch {
      problem = "unread";
    }
    await Promise.all(waiting);
    const words = scanToText(numbers.map((number) => read.get(number) ?? []));
    if (!problem && !words) problem = "file";
    if (problem) {
      setError(problem);
      return setStep("scan");
    }
    await identify(
      {
        text: words,
        front: words.slice(0, 6000),
        marked: splitText(words, "–").chapters.length > 2,
        title: "",
        author: "",
      },
      file.name,
      scanLanguage,
    );
  }

  /** Finds out what the book is, and shows it to be checked. */
  async function identify(read: ReadBook, name: string, own: Language) {
    setStep("recognising");
    const lines = read.marked ? [] : shortLines(read.text);
    const numbered = numberedLines(read.text, lines);
    const [known, starts] = await Promise.all([
      recognise(
        read.front,
        `File name: ${name}\nTitle in the file: ${read.title}\nAuthor in the file: ${read.author}`.slice(
          0,
          600,
        ),
      ).catch(() => null),
      lines.length > 1 && numbered.length === 0
        ? findChapters(withWords(read.text, lines)).catch(() => [])
        : [],
    ]);
    const marked = markChapters(
      read.text,
      numbered.length > 0 ? numbered : starts.map((at) => lines[at]),
    );
    setText(withoutTitlePage(marked));
    const title = known?.title || read.title.slice(0, 120);
    const author = known?.author || read.author.slice(0, 120);
    setDraft({
      title,
      author,
      genre: known?.genre ?? "classics",
      language: known?.language ?? guessLanguage(read.front, own),
      blurb: known?.blurb ?? "",
    });
    setStep("check");
    findAuthor(author, title);
  }

  function save() {
    if (!draft) return;
    const missing: AddError | null = !draft.title.trim()
      ? "title"
      : !draft.author.trim()
        ? "author"
        : !mine
          ? "mine"
          : null;
    setError(missing);
    if (missing) {
      document.getElementById(missing)?.focus();
      return;
    }
    startSaving(async () => {
      const result = await addBook({
        ...draft,
        writer: writer?.slug ?? null,
        text,
        mine,
      }).catch(() => ({ error: "failed" as const }));
      if ("error" in result) setError(result.error);
      else router.push(`/book/${result.slug}`);
    });
  }

  const alert = (...names: AddError[]) =>
    error && names.includes(error) ? (
      <p role="alert" className="mt-2 text-sm text-danger">
        {t.errors[error]}
      </p>
    ) : null;

  if (step === "scan" && scan)
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          readPages(scan);
        }}
        className="rise mt-6 max-w-[640px]"
      >
        <h2 className="font-serif text-section font-medium text-balance">
          {t.scan.title}
        </h2>
        <p className="mt-2 text-pretty">{t.scan.ask}</p>
        {scan.pages > mostScanned && (
          <p className="mt-2 text-pretty">
            {fill(t.scan.part, { pages: scan.pages, most: mostScanned })}
          </p>
        )}
        <fieldset className="mt-6">
          <legend className="text-sm font-medium">{t.scan.language}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {Object.entries(languages).map(([code, name]) => (
              <label key={code} className={choice}>
                <input
                  type="radio"
                  name="scan-language"
                  checked={scanLanguage === code}
                  onChange={() => {
                    if (!isLanguage(code)) return;
                    setScanLanguage(code);
                    // Pages read as another language may be full of mistakes.
                    setScan({ ...scan, read: new Map() });
                  }}
                  className="sr-only"
                />
                <span lang={code}>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {alert("unread", "enough", "file")}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button className="w-full sm:w-auto">{t.scan.start}</Button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setScan(null);
              setStep("choose");
            }}
            className={`w-full sm:w-auto ${buttonStyle("quiet")}`}
          >
            {t.other}
          </button>
        </div>
      </form>
    );

  if (step !== "check" || !draft || !book) {
    const busy = step !== "choose";
    const total = Math.min(scan?.pages ?? 0, mostScanned);
    const status =
      step === "reading"
        ? t.reading
        : step === "scanning"
          ? fill(t.scan.reading, { done, total })
          : step === "recognising"
            ? t.finding
            : "";
    return (
      <div className="mt-2 max-w-[640px]">
        <p className="font-serif text-book text-pretty">{t.intro}</p>
        <label
          onDragOver={(event: DragEvent) => {
            event.preventDefault();
            setOver(!busy);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event: DragEvent) => {
            event.preventDefault();
            setOver(false);
            const file = event.dataTransfer.files[0];
            if (file && !busy) open(file);
          }}
          className={`mt-6 flex min-h-64 flex-col items-center justify-center rounded-sheet border border-dashed px-6 py-8 text-center has-focus-visible:outline-2 has-focus-visible:outline-accent ${over ? "border-accent bg-surface" : "border-muted"} ${busy ? "" : "cursor-pointer hover:bg-surface"}`}
        >
          <FileText
            aria-hidden
            size={32}
            strokeWidth={1.5}
            className="text-accent"
          />
          {busy ? (
            <span className="mt-4 block w-full max-w-80">
              <span role="status" className="mb-3 block font-medium">
                {status}
              </span>
              <ProgressBar
                value={
                  step === "reading"
                    ? done * 0.8
                    : step === "scanning"
                      ? (done / total) * 0.8
                      : 0.9
                }
                label={status}
              />
            </span>
          ) : (
            <>
              <span className="mt-4 font-serif text-section font-medium">
                {t.choose}
              </span>
              <span className="mt-1 text-sm text-muted">{t.kinds}</span>
            </>
          )}
          <input
            type="file"
            accept=".pdf,.odt,.txt,application/pdf,application/vnd.oasis.opendocument.text,text/plain"
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) open(file);
            }}
          />
        </label>
        {error && (
          <p role="alert" className="mt-4 text-danger">
            {t.errors[error]}
          </p>
        )}
        <p className="mt-6 flex gap-3 text-sm text-muted">
          <Lock
            aria-hidden
            size={20}
            strokeWidth={1.5}
            className="shrink-0 text-accent"
          />
          {t.privacy}
        </p>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="rise mt-6 grid grid-cols-1 gap-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-16"
    >
      <div aria-hidden className="w-32 md:w-full">
        <Cover
          book={{
            slug: "own-cover",
            title: draft.title || t.bookTitle,
            author: draft.author,
            cover: { src: null, width: 600, height: 900 },
          }}
        />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-6">
        <p className="font-serif text-book text-pretty">{t.check}</p>
        <TextField
          name="title"
          label={t.bookTitle}
          maxLength={120}
          value={draft.title}
          onChange={(event) => change({ title: event.target.value })}
          error={error === "title" ? t.errors.title : undefined}
        />
        <div>
          <TextField
            name="author"
            label={t.author}
            maxLength={120}
            value={draft.author}
            onChange={(event) => {
              change({ author: event.target.value });
              // Whoever we found is not this person any more.
              wanted.current = "";
              setWriter(null);
              setSearching(false);
            }}
            onBlur={() => {
              if (!writer && !searching && draft.author !== wanted.current)
                findAuthor(draft.author, draft.title);
            }}
            error={error === "author" ? t.errors.author : undefined}
          />
          <div role="status" className="mt-2">
            {searching ? (
              <p className="text-sm text-muted">{t.searchingAuthor}</p>
            ) : writer ? (
              <div className="rise rounded-control border border-line bg-surface p-4">
                <p className="font-serif font-medium">{writer.name}</p>
                {writer.years && (
                  <p className="text-sm text-muted">{writer.years}</p>
                )}
                {writer.about && (
                  <p className="mt-2 text-sm text-pretty">{writer.about}</p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    wanted.current = draft.author;
                    setWriter(null);
                  }}
                  className="mt-1 min-h-11 cursor-pointer text-sm font-medium text-accent"
                >
                  {t.notThem}
                </button>
              </div>
            ) : (
              draft.author && <p className="text-sm text-muted">{t.noAuthor}</p>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-medium">
            {messages.author.shelf}
          </legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {genres.map((genre) => (
              <label key={genre} className={choice}>
                <input
                  type="radio"
                  name="genre"
                  checked={draft.genre === genre}
                  onChange={() => change({ genre })}
                  className="sr-only"
                />
                {messages.genres[genre]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">
            {messages.author.language}
          </legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {Object.entries(languages).map(([code, name]) => (
              <label key={code} className={choice}>
                <input
                  type="radio"
                  name="language"
                  checked={draft.language === code}
                  onChange={() => {
                    if (isLanguage(code)) change({ language: code });
                  }}
                  className="sr-only"
                />
                <span lang={code}>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="blurb" className="text-sm font-medium">
            {messages.author.blurb}
          </label>
          <textarea
            id="blurb"
            rows={3}
            maxLength={600}
            value={draft.blurb}
            onChange={(event) => change({ blurb: event.target.value })}
            className="mt-1 w-full rounded-control border border-muted bg-surface px-4 py-3"
          />
        </div>

        <div>
          <p className="font-medium">
            {fill(messages.author.counted, {
              chapters: book.chapters.length,
              pages: book.pages.length,
            })}
          </p>
          <details>
            <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-accent">
              {t.showChapters}
            </summary>
            <ol
              lang={draft.language}
              className="max-h-80 divide-y divide-line overflow-y-auto rounded-control border border-line px-4"
            >
              {book.chapters.map((chapter) => (
                <li key={chapter.start} className="py-3">
                  <p className="font-serif font-medium break-words">
                    {chapter.title === "–" ? draft.title : chapter.title}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {book.paragraphs[chapter.start] as string}
                  </p>
                </li>
              ))}
            </ol>
          </details>
        </div>

        <div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              id="mine"
              type="checkbox"
              checked={mine}
              onChange={(event) => setMine(event.target.checked)}
              className="size-5 shrink-0 accent-accent"
            />
            {t.mine}
          </label>
          {alert("mine", "failed", "many", "long", "file")}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button disabled={saving} className="w-full sm:w-auto">
              {saving ? t.saving : t.save}
            </Button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setError(null);
                setText("");
                setStep("choose");
              }}
              className={`w-full sm:w-auto ${buttonStyle("quiet")}`}
            >
              {t.other}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
