"use client";

import {
  ALargeSmall,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize,
  Minimize,
  Heart,
  NotebookPen,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { CoverMorph } from "@/components/library/CoverMorph";
import { buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { BookText, ChapterText } from "@/lib/books/text";
import { useI18n } from "@/lib/i18n/client";
import { fill, type Language } from "@/lib/i18n/languages";
import {
  oneYear,
  placesCookie,
  withPlace,
  type Place,
} from "@/lib/progress-cookie";
import {
  formatSettings,
  looks,
  settingsCookie,
  sizes,
  type ReaderSettings,
} from "@/lib/reader-settings";
import { savePlace } from "./actions";
import { deleteAudio } from "./audio";
import { newId } from "./db";
import { BookSheet } from "./BookSheet";
import { ChapterPane } from "./ChapterPane";
import { PageSlider } from "./PageSlider";
import { startPageTurn, type PageTurn } from "./pageTurn";
import { LineSheet } from "./LineSheet";
import { ListenButton } from "./ListenButton";
import { NotesSheet } from "./NotesSheet";
import { useShelf } from "./shelf";
import { anchorKey, noMarks, useStored } from "./storage";
import { VoiceNotes } from "./VoiceNotes";

const wordsPerMinute = 230;

/** How long a finger rests on a line before it opens. */
const holdTime = 450;

const showingOthers = { on: true };

/**
 * Where we are. Chapters lie side by side on one long strip, measured in
 * screens. `left` is where this chapter begins on it. The strip never shifts
 * when the chapter changes, so turning into a new one is as smooth as any page.
 */
type Position = { chapter: number; screen: number; left: number };
type Measured = {
  /** How many screens each loaded chapter fills. */
  counts: Record<number, number>;
  /** The screen on which each paragraph begins: [paragraph, screen]. */
  starts: Record<number, [number, number][]>;
};

/** Cookies set by the server arrive encoded. */
const readCookie = (name: string) =>
  decodeURIComponent(
    document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? "",
  );
const writeCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=${oneYear}; samesite=lax`;
};

const wordsIn = (paragraphs: BookText["paragraphs"]) =>
  paragraphs.reduce(
    (sum, p) => sum + (typeof p === "string" ? p.split(/\s+/).length : 0),
    0,
  );

function anchorOf(key: string) {
  const [paragraph, sentence] = key.split(".").map(Number);
  return { paragraph, sentence };
}

export function Reader({
  slug,
  title,
  language,
  username,
  onDevice,
  chapters,
  pages,
  firstChapter,
  firstParagraph,
  firstSettings,
  firstTime,
}: {
  slug: string;
  title: string;
  /** The language the book is written in. */
  language: Language;
  username: string;
  /** The test account has no row in the database, so a cookie keeps its place. */
  onDevice: boolean;
  chapters: BookText["chapters"];
  pages: number[];
  firstChapter: ChapterText;
  firstParagraph: number;
  firstSettings: ReaderSettings;
  /** They have never read here before, so show how pages turn. */
  firstTime: boolean;
}) {
  const { messages } = useI18n();
  const t = messages.reader;

  const [texts, setTexts] = useState<Record<number, ChapterText>>({
    [firstChapter.index]: firstChapter,
  });
  const [position, setPosition] = useState<Position>({
    chapter: firstChapter.index,
    screen: 0,
    left: 0,
  });
  const [measured, setMeasured] = useState<Measured>({
    counts: {},
    starts: {},
  });
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(firstSettings);
  const [controls, setControls] = useState(true);
  const [sheet, setSheet] = useState<
    "contents" | "look" | "end" | "line" | "notes" | "book" | null
  >(null);
  const [failed, setFailed] = useState(false);
  const [moved, setMoved] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [line, setLine] = useState<{ key: string; quote: string } | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);

  /* What they have marked */

  const { shelf, act, refresh, problem } = useShelf(username, onDevice, slug);
  const marks = shelf?.books[slug] ?? noMarks;
  const [others, saveOthers] = useStored("bookedin:others", showingOthers);
  const showOthers = others?.on ?? true;
  const comments = useMemo(
    () => marks.comments.filter((comment) => showOthers || !comment.by),
    [marks.comments, showOthers],
  );
  const voiceNotes = useMemo(
    () => marks.voiceNotes.filter((note) => showOthers || !note.by),
    [marks.voiceNotes, showOthers],
  );
  const lineMarks = useMemo(
    () => ({
      highlights: new Set(marks.highlights),
      commented: new Set(
        [...comments, ...voiceNotes].map(anchorKey),
      ),
      fresh,
    }),
    [marks.highlights, comments, voiceNotes, fresh],
  );

  function openLine(element: HTMLElement) {
    setLine({
      key: element.dataset.line!,
      quote: element.textContent!.trim(),
    });
    setControls(false);
    setSheet("line");
    refresh();
  }

  const root = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  /** The paragraph to keep in view when the text is laid out again. */
  const anchor = useRef(firstParagraph);
  const relayout = useRef(true);
  /** An empty box over the book, where the turning page is drawn. */
  const layer = useRef<HTMLDivElement>(null);
  const turning = useRef<PageTurn | null>(null);
  const glide = useRef(false);
  const loading = useRef(new Map<number, Promise<ChapterText>>());
  const drag = useRef<{
    x: number;
    y: number;
    at: number;
    moved: boolean;
    /** Which way the page is being turned, if there is a page to turn to. */
    by: 1 | -1 | null;
  } | null>(null);
  const place = useRef<Place | null>(null);

  const { chapter, screen } = position;
  const count = measured.counts[chapter];
  const last = chapters.length - 1;

  /* Loading chapters */

  const load = useCallback(
    (index: number) => {
      let request = loading.current.get(index);
      if (!request) {
        request = fetch(`/api/books/${slug}/chapters/${index}`).then(
          (response) => {
            if (!response.ok) throw new Error(`Chapter ${index} did not load`);
            return response.json() as Promise<ChapterText>;
          },
        );
        loading.current.set(index, request);
        request.then(
          (text) => {
            setTexts((all) => ({ ...all, [index]: text }));
            setFailed(false);
          },
          () => loading.current.delete(index),
        );
      }
      return request;
    },
    [slug],
  );

  // Have the chapters on both sides ready before they are needed.
  useEffect(() => {
    for (const index of [chapter + 1, chapter - 1])
      if (index >= 0 && index <= last && !texts[index])
        load(index).catch(() => {});
  }, [chapter, last, load, texts]);

  /* Laying out */

  const measure = useCallback(() => {
    if (!book.current || !strip.current) return;
    const width = book.current.clientWidth;
    const counts: Measured["counts"] = {};
    const starts: Measured["starts"] = {};
    for (const pane of strip.current.querySelectorAll<HTMLElement>(
      "[data-pane]",
    )) {
      const index = Number(pane.dataset.pane);
      const columns = pane.firstElementChild as HTMLElement;
      const from = columns.getBoundingClientRect().left;
      starts[index] = [
        ...columns.querySelectorAll<HTMLElement>("[data-n]"),
      ].map((element) => [
        Number(element.dataset.n),
        Math.floor((element.getClientRects()[0].left - from) / width + 0.01),
      ]);
      const style = getComputedStyle(columns);
      const gap = parseFloat(style.columnGap);
      // The last column may stop short of a full screen.
      counts[index] = Math.max(
        1,
        Math.ceil((columns.scrollWidth + gap) / width - 0.05),
      );
    }
    setMeasured({ counts, starts });

    if (!relayout.current) return;
    relayout.current = false;
    turning.current?.stop();
    setPosition((now) => ({
      ...now,
      screen:
        starts[now.chapter]?.findLast(([n]) => n <= anchor.current)?.[1] ?? 0,
    }));
    setReady(true);
  }, []);

  useLayoutEffect(measure, [measure, texts, chapter, settings]);

  useEffect(() => {
    const again = () => {
      relayout.current = true;
      measure();
    };
    const observer = new ResizeObserver(again);
    if (book.current) observer.observe(book.current);
    document.fonts.ready.then(again);
    return () => {
      observer.disconnect();
      turning.current?.stop();
    };
  }, [measure]);

  // Put the strip where we are. It glides only when a page is let go.
  useLayoutEffect(() => {
    if (!strip.current) return;
    strip.current.style.transition = glide.current
      ? "transform var(--slow) var(--glide)"
      : "none";
    strip.current.style.transform = `translate3d(${-(position.left + position.screen) * 100}%, 0, 0)`;
    glide.current = false;
  }, [position]);

  /* Knowing the page */

  const paragraph =
    (measured.starts[chapter]?.find(([, at]) => at === screen) ??
      measured.starts[chapter]?.findLast(([, at]) => at < screen))?.[0] ??
    firstParagraph;
  const atEnd = chapter === last && count !== undefined && screen === count - 1;
  const page = atEnd
    ? pages.length
    : Math.max(1, pages.findLastIndex((first) => first <= paragraph) + 1);
  const left = texts[chapter]
    ? Math.ceil(
        wordsIn(
          texts[chapter].paragraphs.slice(
            Math.max(0, paragraph - texts[chapter].start),
          ),
        ) / wordsPerMinute,
      )
    : 0;

  useEffect(() => {
    if (!ready) return;
    anchor.current = paragraph;
    place.current = { page, paragraph };
    if (onDevice) {
      const name = placesCookie(username);
      writeCookie(name, withPlace(readCookie(name), slug, place.current));
      return;
    }
    // Save once they settle on a page, or at once if they leave the tab.
    let saved = false;
    const save = () => {
      if (saved) return;
      saved = true;
      fetch("/api/progress", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, page, paragraph }),
      }).catch(() => {});
    };
    const leaving = () => {
      if (document.visibilityState === "hidden") save();
    };
    const timer = setTimeout(save, 2000);
    document.addEventListener("visibilitychange", leaving);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", leaving);
    };
  }, [ready, paragraph, page, slug, username, onDevice]);

  // Tell the server on the way out, so the other screens are up to date.
  useEffect(
    () => () => {
      if (place.current) savePlace(slug, place.current).catch(() => {});
    },
    [slug],
  );

  /* Moving */

  /** The next or previous screen, or null if it is not there or not loaded. */
  function beside(by: 1 | -1): Position | null {
    if (count === undefined) return null;
    const next = screen + by;
    if (next >= 0 && next < count) return { ...position, screen: next };
    const screens = measured.counts[chapter + by];
    if (screens === undefined) return null;
    return by === 1
      ? { chapter: chapter + 1, screen: 0, left: position.left + count }
      : {
          chapter: chapter - 1,
          screen: screens - 1,
          left: position.left - screens,
        };
  }

  /** Lifts the page. The text underneath must move to `to` right after. */
  function lift(by: 1 | -1, to: Position) {
    turning.current?.stop();
    turning.current = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const paneOf = (index: number) =>
      strip.current?.querySelector<HTMLElement>(`[data-pane="${index}"]`);
    const [here, there] = [paneOf(chapter), paneOf(to.chapter)];
    if (!here || !there || !layer.current) return;
    turning.current = startPageTurn({
      layer: layer.current,
      from: { pane: here, screen },
      to: { pane: there, screen: to.screen },
      by,
      plain: settings.look === "plain",
    });
  }

  function turn(by: 1 | -1, lifted = false) {
    setControls(false);
    setMoved(true);
    const to = beside(by);
    if (to) {
      if (!lifted) lift(by, to);
      turning.current?.settle(true);
      setPosition(to);
      return;
    }
    snapBack();
    if (by === 1 && chapter === last) setSheet("end");
    else if (chapter + by >= 0) load(chapter + by).catch(() => setFailed(true));
  }

  function moveStrip(to: Position, pixels = 0) {
    if (!strip.current) return;
    strip.current.style.transition = "none";
    strip.current.style.transform = `translate3d(calc(${-(to.left + to.screen) * 100}% + ${pixels}px), 0, 0)`;
  }

  function snapBack() {
    glide.current = true;
    setPosition({ ...position });
  }

  /** Lays down a page that was lifted but not turned. */
  function letGo(lifted: boolean) {
    if (lifted && turning.current)
      turning.current.settle(false, () => moveStrip(position));
    else snapBack();
  }

  async function goTo(target: number) {
    const index = chapters.findLastIndex(({ start }) => start <= target);
    try {
      if (!texts[index]) await load(index);
    } catch {
      setFailed(true);
      return;
    }
    anchor.current = target;
    relayout.current = true;
    // A new strip, starting here. The layout step finds the right screen.
    setPosition({ chapter: index, screen: 0, left: 0 });
    if (index === chapter) measure();
    strip.current?.parentElement?.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      360,
    );
  }

  function change(next: (now: ReaderSettings) => Partial<ReaderSettings>) {
    relayout.current = true;
    setSettings((now) => ({ ...now, ...next(now) }));
  }
  useEffect(() => {
    writeCookie(settingsCookie, formatSettings(settings));
  }, [settings]);

  function pointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
      moved: false,
      by: null,
    };
    const element = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-line]",
    );
    if (element)
      hold.current = setTimeout(() => {
        drag.current = null;
        getSelection()?.removeAllRanges();
        openLine(element);
      }, holdTime);
  }

  function pointerMove(event: PointerEvent) {
    const from = drag.current;
    if (
      from &&
      Math.hypot(event.clientX - from.x, event.clientY - from.y) >= 8
    )
      clearTimeout(hold.current);
    // A mouse selects text. A finger drags the page.
    if (
      !drag.current ||
      event.pointerType === "mouse" ||
      !strip.current ||
      !book.current
    )
      return;
    const x = event.clientX - drag.current.x;
    if (!drag.current.moved) {
      if (Math.abs(x) < 8 || getSelection()?.toString()) return;
      drag.current.moved = true;
      const by = x < 0 ? 1 : -1;
      const to = beside(by);
      if (to) {
        drag.current.by = by;
        lift(by, to);
        if (turning.current) moveStrip(to);
      }
    }
    const { by } = drag.current;
    if (by) turning.current?.drag(-x * by);
    // There is no page that way, so it only gives a little.
    else moveStrip(position, x / 4);
  }

  function pointerUp(event: PointerEvent) {
    clearTimeout(hold.current);
    const start = drag.current;
    drag.current = null;
    if (!start || !book.current) return;
    const x = event.clientX - start.x;
    if (start.moved) {
      const by = start.by ?? (x < 0 ? 1 : -1);
      const quick = event.timeStamp - start.at < 300;
      const far = -x * by > (quick ? 24 : book.current.clientWidth / 5);
      if (far) turn(by, start.by !== null);
      else letGo(start.by !== null);
      return;
    }
    // A tap, unless they were selecting words.
    if (
      Math.hypot(x, event.clientY - start.y) > 8 ||
      getSelection()?.toString()
    )
      return;
    const side = event.clientX / window.innerWidth;
    if (side < 0.3) turn(-1);
    else if (side > 0.7) turn(1);
    else setControls(!controls);
  }

  const onKey = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    onKey.current = (event) => {
      if (sheet || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.matches("input, textarea, select")) return;
      // With the keyboard: select some words, then press Enter.
      const picked = getSelection();
      if (event.key === "Enter" && picked?.toString()) {
        const element =
          picked.anchorNode?.parentElement?.closest<HTMLElement>("[data-line]");
        if (element) {
          event.preventDefault();
          openLine(element);
          return;
        }
      }
      const onButton = target.matches("button, a");
      if (
        ["ArrowRight", "PageDown"].includes(event.key) ||
        (event.key === " " && !event.shiftKey && !onButton)
      ) {
        event.preventDefault();
        turn(1);
      } else if (
        ["ArrowLeft", "PageUp"].includes(event.key) ||
        (event.key === " " && !onButton)
      ) {
        event.preventDefault();
        turn(-1);
      } else if (event.key === "Escape") setControls(!controls);
    };
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey.current(event);
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }, []);

  /* Settling in */

  // Show the controls for a moment, then leave only the page.
  useEffect(() => {
    const timer = setTimeout(
      () => {
        if (!root.current?.querySelector("[data-bar] :focus-visible"))
          setControls(false);
      },
      firstTime ? 7000 : 3500,
    );
    return () => clearTimeout(timer);
  }, [firstTime]);

  useEffect(() => {
    const update = () => setFullScreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  // Keep a phone from going dark in the middle of a page.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock?.request("screen");
        if (gone) lock?.release();
      } catch {
        // Low battery, or not allowed. Reading still works.
      }
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hold);
      lock?.release().catch(() => {});
    };
  }, []);

  /* Drawing */

  const shown = [chapter - 1, chapter, chapter + 1].filter(
    (index) => texts[index],
  );
  const leftOf = (index: number) =>
    index === chapter
      ? position.left
      : index > chapter
        ? position.left + (count ?? 0)
        : position.left - (measured.counts[index] ?? 0);

  const [fontSize, lineHeight] = sizes[settings.size];
  const bar = `absolute inset-x-0 z-10 border-line bg-surface transition duration-(--base) ease-glide focus-within:translate-y-0 focus-within:opacity-100 focus-within:pointer-events-auto`;
  const iconButton =
    "grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-muted transition-transform duration-(--fast) ease-glide hover:text-ink active:scale-[0.98]";

  return (
    <div
      ref={root}
      data-theme={settings.look === "night" ? "dark" : undefined}
      className={`paper fixed inset-0 overflow-hidden text-ink select-text ${settings.look === "plain" ? "plain" : ""}`}
      style={
        {
          "--book-size": `${fontSize}px`,
          "--book-line": `${lineHeight}px`,
        } as React.CSSProperties
      }
    >
      <h1 className="sr-only">{title}</h1>

      <main
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={() => {
          clearTimeout(hold.current);
          if (drag.current?.moved) letGo(drag.current.by !== null);
          drag.current = null;
        }}
        className="absolute inset-0 touch-pinch-zoom"
      >
        <CoverMorph slug={slug}>
          <div
            ref={book}
            className="book-page absolute inset-0 mx-auto overflow-clip"
          >
            <div
              className={`absolute inset-0 transition-opacity duration-(--base) ${ready ? "" : "opacity-0"}`}
            >
              <div
                ref={strip}
                className="absolute inset-0 will-change-transform"
              >
                {shown.map((index) => (
                  <div
                    key={index}
                    data-pane={index}
                    inert={index !== chapter}
                    className={`absolute inset-y-0 w-full ${index !== chapter && measured.counts[index] === undefined ? "invisible" : ""}`}
                    style={{ left: `${leftOf(index) * 100}%` }}
                  >
                    <ChapterPane
                      chapter={texts[index]}
                      info={chapters[index]}
                      language={language}
                      marks={lineMarks}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div aria-hidden className="book-fold" />
            <div ref={layer} aria-hidden inert className="page-turn" />
          </div>
        </CoverMorph>
      </main>

      <p className="pointer-events-none absolute inset-x-0 bottom-0 pb-4 text-center text-sm text-muted">
        <span className="sr-only" role="status">
          {fill(messages.book.progress, { page, pages: pages.length })}
        </span>
        <span aria-hidden>{page}</span>
      </p>

      {firstTime && (
        <p
          className={`pointer-events-none absolute inset-x-6 bottom-40 z-10 mx-auto w-fit rounded-sheet border border-line bg-surface px-6 py-3 text-center text-balance shadow-float transition-opacity duration-(--base) ${controls && !moved ? "" : "opacity-0"}`}
        >
          {t.hint}
        </p>
      )}

      {problem && !sheet && (
        <p
          role="alert"
          className="absolute inset-x-6 top-20 z-10 mx-auto w-fit rounded-sheet border border-line bg-surface px-6 py-3 text-center text-danger shadow-float"
        >
          {messages.marks[problem]}
        </p>
      )}

      {failed && (
        <p
          role="alert"
          className="absolute inset-x-6 bottom-32 z-10 mx-auto w-fit rounded-sheet border border-line bg-surface px-6 py-3 text-center shadow-float"
        >
          {t.failed}
        </p>
      )}

      <button
        type="button"
        aria-label={t.previous}
        onClick={() => turn(-1)}
        disabled={chapter === 0 && screen === 0}
        className="group absolute inset-y-24 left-0 hidden w-16 cursor-pointer place-items-center text-muted disabled:hidden lg:grid"
      >
        <ChevronLeft
          aria-hidden
          size={24}
          strokeWidth={1.5}
          className="opacity-50 transition duration-(--base) ease-glide group-hover:-translate-x-1 group-hover:opacity-100"
        />
      </button>
      <button
        type="button"
        aria-label={t.next}
        onClick={() => turn(1)}
        className="group absolute inset-y-24 right-0 hidden w-16 cursor-pointer place-items-center text-muted lg:grid"
      >
        <ChevronRight
          aria-hidden
          size={24}
          strokeWidth={1.5}
          className="opacity-50 transition duration-(--base) ease-glide group-hover:translate-x-1 group-hover:opacity-100"
        />
      </button>

      <div
        data-bar
        className={`${bar} top-0 border-b ${controls ? "" : "pointer-events-none -translate-y-full opacity-0"}`}
      >
        <div className="mx-auto flex max-w-[1120px] items-center gap-1 px-2 py-2 lg:px-6">
          <Link
            href={`/book/${slug}`}
            aria-label={t.close}
            className={`${iconButton} group`}
          >
            <ArrowLeft
              aria-hidden
              size={20}
              strokeWidth={1.5}
              className="transition-transform duration-(--base) ease-glide group-hover:-translate-x-1"
            />
          </Link>
          <p className="min-w-0 flex-1 truncate px-2 font-serif font-medium">
            {title}
          </p>
          <button
            type="button"
            aria-label={messages.marks.notes}
            onClick={() => setSheet("notes")}
            className={iconButton}
          >
            <NotebookPen aria-hidden size={20} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label={messages.marks.likeAndReview}
            onClick={() => setSheet("book")}
            className={`${iconButton} ${marks.liked ? "!text-accent" : ""}`}
          >
            <Heart
              aria-hidden
              size={20}
              strokeWidth={1.5}
              fill={marks.liked ? "currentColor" : "none"}
            />
          </button>
          <button
            type="button"
            aria-label={t.contents}
            onClick={() => setSheet("contents")}
            className={iconButton}
          >
            <List aria-hidden size={20} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label={t.look}
            onClick={() => setSheet("look")}
            className={iconButton}
          >
            <ALargeSmall aria-hidden size={20} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label={fullScreen ? t.leaveFullScreen : t.fullScreen}
            onClick={() =>
              (fullScreen
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen?.()
              )?.catch(() => {})
            }
            className={`${iconButton} max-sm:hidden`}
          >
            {fullScreen ? (
              <Minimize aria-hidden size={20} strokeWidth={1.5} />
            ) : (
              <Maximize aria-hidden size={20} strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      <div
        data-bar
        className={`${bar} bottom-0 border-t ${controls ? "" : "pointer-events-none translate-y-full opacity-0"}`}
      >
        <PageSlider
          chapters={chapters}
          language={language}
          pages={pages}
          page={page}
          onPick={(picked) => goTo(pages[picked - 1])}
        >
          {left > 1 ? fill(t.timeLeft, { minutes: left }) : t.almostDone}
        </PageSlider>
        <div className="-mt-2 pb-2 text-center text-sm">
          <ListenButton
            key={page}
            book={slug}
            text={() => {
              const from = pages[page - 1];
              const to = pages[page] ?? Infinity;
              return Object.values(texts)
                .sort((a, b) => a.start - b.start)
                .flatMap(({ start, paragraphs }) =>
                  paragraphs.filter(
                    (p, i): p is string =>
                      typeof p === "string" &&
                      start + i >= from &&
                      start + i < to,
                  ),
                )
                .join(" ");
            }}
          />
        </div>
      </div>

      <Sheet
        open={sheet === "contents"}
        onClose={() => setSheet(null)}
        title={t.contents}
        closeLabel={t.closeSheet}
      >
        <ol lang={language} className="font-serif">
          {chapters.map((entry, index) => (
            <li key={index}>
              {entry.part && entry.part !== chapters[index - 1]?.part && (
                <p className="pt-6 pb-2 font-sans text-sm text-muted">
                  {entry.part}
                </p>
              )}
              <button
                type="button"
                ref={(element) => {
                  if (sheet === "contents" && index === chapter)
                    element?.scrollIntoView({ block: "center" });
                }}
                aria-current={index === chapter ? "true" : undefined}
                onClick={() => {
                  setSheet(null);
                  setControls(false);
                  goTo(entry.start);
                }}
                className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 border-b border-line py-2 text-left hover:text-accent aria-current:font-medium aria-current:text-accent"
              >
                <span>{entry.title}</span>
                <span className="font-sans text-sm text-muted">
                  {pages.findLastIndex((first) => first <= entry.start) + 1}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </Sheet>

      <Sheet
        open={sheet === "look"}
        onClose={() => setSheet(null)}
        title={t.look}
        closeLabel={t.closeSheet}
      >
        <p className="text-sm text-muted">{t.textSize}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              aria-label={step < 0 ? t.smaller : t.larger}
              disabled={!(settings.size + step in sizes)}
              onClick={() =>
                change(({ size }) => ({
                  size: Math.min(sizes.length - 1, Math.max(0, size + step)),
                }))
              }
              className={`${buttonStyle("quiet")} font-serif`}
            >
              <span
                aria-hidden
                className={step < 0 ? "text-base" : "text-section"}
              >
                A
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={showOthers}
          onClick={() => saveOthers(() => ({ on: !showOthers }))}
          className={`mt-6 w-full ${buttonStyle("quiet")}`}
        >
          {showOthers ? messages.marks.othersShown : messages.marks.othersHidden}
        </button>
        <p id="page-look" className="mt-6 text-sm text-muted">
          {t.page}
        </p>
        <div
          role="group"
          aria-labelledby="page-look"
          className="mt-2 grid grid-cols-3 gap-2"
        >
          {looks.map((look) => (
            <button
              key={look}
              type="button"
              aria-pressed={settings.look === look}
              onClick={() => change(() => ({ look }))}
              className="flex cursor-pointer flex-col rounded-control border border-line p-2 text-center text-sm font-medium text-muted transition-transform duration-(--fast) ease-glide active:scale-[0.98] aria-pressed:border-accent aria-pressed:text-accent"
            >
              <span
                aria-hidden
                data-theme={look === "night" ? "dark" : "light"}
                className={`paper mb-2 grid h-16 w-full shrink-0 place-items-center rounded-[6px] font-serif text-section text-ink ${look === "plain" ? "plain" : ""}`}
              >
                Aa
              </span>
              <span className="w-full">{t.looks[look]}</span>
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet
        open={sheet === "line"}
        onClose={() => setSheet(null)}
        title={messages.marks.thisLine}
        closeLabel={t.closeSheet}
      >
        {line && (
          <LineSheet
            key={line.key}
            quote={line.quote}
            bookLanguage={language}
            highlighted={marks.highlights.includes(line.key)}
            comments={comments.filter(
              (comment) => anchorKey(comment) === line.key,
            )}
            onHighlight={() => {
              const on = !marks.highlights.includes(line.key);
              setFresh(on ? line.key : null);
              act({
                type: "highlight",
                book: slug,
                anchor: anchorOf(line.key),
                on,
              });
            }}
            onComment={(text) =>
              act({
                type: "addComment",
                book: slug,
                comment: { ...anchorOf(line.key), id: newId(), text },
              })
            }
            onDelete={(id) => act({ type: "deleteComment", book: slug, id })}
          >
            <VoiceNotes
              notes={voiceNotes.filter(
                (note) => anchorKey(note) === line.key,
              )}
              onAdd={(note) =>
                act({
                  type: "addVoice",
                  book: slug,
                  note: { ...anchorOf(line.key), ...note },
                })
              }
              onTranscript={(id, text) =>
                act({ type: "transcript", book: slug, id, text })
              }
              onDelete={(id) => {
                act({ type: "deleteVoice", book: slug, id });
                deleteAudio(id).catch(() => {});
              }}
            />
          </LineSheet>
        )}
        {problem && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {messages.marks[problem]}
          </p>
        )}
      </Sheet>

      <Sheet
        open={sheet === "notes"}
        onClose={() => setSheet(null)}
        title={messages.marks.notes}
        closeLabel={t.closeSheet}
      >
        <NotesSheet
          page={page}
          pageOf={(n) =>
            Math.max(1, pages.findLastIndex((first) => first <= n) + 1)
          }
          notes={marks.notes}
          onAdd={(text) =>
            act({
              type: "addNote",
              book: slug,
              note: { id: newId(), paragraph, text },
            })
          }
          onDelete={(id) => act({ type: "deleteNote", book: slug, id })}
          onOpen={(target) => {
            setSheet(null);
            goTo(target);
          }}
        />
      </Sheet>

      <Sheet
        open={sheet === "book"}
        onClose={() => setSheet(null)}
        title={title}
        closeLabel={t.closeSheet}
      >
        {shelf && (
          <BookSheet
            liked={marks.liked}
            review={marks.review}
            onLike={() => act({ type: "like", book: slug, on: !marks.liked })}
            onReview={(review) => act({ type: "review", book: slug, review })}
          />
        )}
      </Sheet>

      <Sheet
        open={sheet === "end"}
        onClose={() => setSheet(null)}
        title={messages.book.finished}
        closeLabel={t.closeSheet}
      >
        <p className="text-muted">{fill(t.endText, { title })}</p>
        <div className="mt-6 grid gap-3">
          <Link href="/library" className={buttonStyle("primary")}>
            {t.findNext}
          </Link>
          <Link href={`/book/${slug}`} className={buttonStyle("quiet")}>
            {t.close}
          </Link>
        </div>
      </Sheet>
    </div>
  );
}
