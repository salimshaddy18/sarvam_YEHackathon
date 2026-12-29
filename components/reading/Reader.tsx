"use client";

import {
  ALargeSmall,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
  LockOpen,
  Maximize,
  Minimize,
  Heart,
  Mic,
  NotebookPen,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { CoverMorph } from "@/components/library/CoverMorph";
import { buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { BookBuddy } from "@/components/library/BookBuddy";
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
import { BookmarkList } from "./BookmarkList";
import { BookSheet } from "./BookSheet";
import { ChapterPane } from "./ChapterPane";
import { ChapterSummary } from "./ChapterSummary";
import { PageCounter } from "./PageCounter";
import { measureSides, sidesPerScreen, type Sides } from "./sides";
import { PageSlider } from "./PageSlider";
import { startPageTurn, type PageTurn } from "./pageTurn";
import { findFlags, type Flag } from "./flags";
import { LineFlag } from "./LineFlag";
import { LineSheet } from "./LineSheet";
import { ListenButton, ListenChoices } from "./ListenButton";
import { MarkMenu } from "./MarkMenu";
import { NotesSheet } from "./NotesSheet";
import styles from "./reader.module.css";
import { RelayPanel } from "./relay/RelayPanel";
import { Ribbon } from "./Ribbon";
import { screenOf, spotOn } from "./spots";
import { useShelf } from "./shelf";
import { anchorKey, noMarks, useStored, type Spot } from "./storage";
import { TheEnd, type Ending } from "./TheEnd";
import { useReadingTime } from "./useReadingTime";
import { VoiceNotes } from "./VoiceNotes";
import type { BookMood } from "./voices";

/** Many readers never open it, so it loads when they do. */
const TalkSheet = dynamic(() =>
  import("@/components/library/TalkToBook").then((file) => file.TalkSheet),
);

const wordsPerMinute = 230;
const neverMarked = { found: false };

/** How long a finger rests on a line before it opens. */
const holdTime = 450;
/** How long the mouse must rest before the menu bars go away again. */
const restTime = 2500;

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
  /** The same, by side. An open book shows two sides on each screen. */
  sides: Record<number, Sides>;
  perScreen: number;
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
  mood,
  username,
  onDevice,
  chapters,
  pages,
  firstChapter,
  firstParagraph,
  firstSettings,
  firstTime,
  relay,
  relayOpen,
  ending,
}: {
  slug: string;
  title: string;
  /** The language the book is written in. */
  language: Language;
  /** Decides the voice that reads it aloud. */
  mood: BookMood;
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
  /** The chapter of this book they have to explain in a relay, if any. */
  relay?: { id: string; chapter: number };
  /** They came from the relay, so it is beside the book from the start. */
  relayOpen: boolean;
  /** For when they turn the last page. */
  ending: Ending;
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
    sides: {},
    perScreen: 1,
  });
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(firstSettings);
  const [controls, setControls] = useState(true);
  const [sheet, setSheet] = useState<
    | "contents"
    | "summary"
    | "look"
    | "end"
    | "talk"
    | "comment"
    | "voice"
    | "line"
    | "notes"
    | "book"
    | null
  >(null);
  /** Stays once opened, so closing the panel does not end the talk. */
  const [met, setMet] = useState(false);
  const talk = () => {
    setMet(true);
    setSheet("talk");
  };
  const [failed, setFailed] = useState(false);
  const [explaining, setExplaining] = useState(relayOpen);
  const beside = explaining && relay;
  const [moved, setMoved] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [line, setLine] = useState<{ keys: string[]; quote: string } | null>(
    null,
  );
  const [fresh, setFresh] = useState<string[]>([]);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The lines they picked, and where to show what can be done with them. */
  const [picked, setPicked] = useState<{
    keys: string[];
    quote: string;
    x: number;
    y: number;
    above: boolean;
    by: "mouse" | "keyboard" | "hold";
  } | null>(null);
  const [marking, saveMarking] = useStored("bookedin:marking", neverMarked);

  /* What they have marked */

  const { shelf, act, refresh, problem } = useShelf(username, onDevice, slug);
  // Shelves kept in the browser may be older than some kinds of marks.
  const marks = { ...noMarks, ...shelf?.books[slug] };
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
  const spoken = useMemo(() => new Set(voiceNotes.map(anchorKey)), [voiceNotes]);
  const written = useMemo(() => new Set(comments.map(anchorKey)), [comments]);
  const lineMarks = useMemo(
    () => ({
      highlights: new Set(marks.highlights),
      commented: new Set([...spoken, ...written]),
      fresh,
      held: picked?.by === "hold" ? picked.keys[0] : null,
    }),
    [marks.highlights, spoken, written, fresh, picked],
  );

  /** Shows the menu above the first of these lines, or below if it is high up. */
  function offer(
    lines: HTMLElement[],
    box: DOMRect,
    by: "mouse" | "keyboard" | "hold",
  ) {
    setPicked({
      keys: lines.map((line) => line.dataset.line!),
      quote: lines.map((line) => line.textContent!.trim()).join(" "),
      x: box.left + box.width / 2,
      y: box.top > 120 ? box.top - 8 : box.bottom + 8,
      above: box.top > 120,
      by,
    });
    saveMarking(() => ({ found: true }));
    refresh();
  }

  /** The lines with selected words in them. */
  function offerSelection(by: "mouse" | "keyboard") {
    const selection = getSelection();
    if (!selection?.toString().trim()) return false;
    const range = selection.getRangeAt(0);
    const lines = Array.from(
      book.current?.querySelectorAll<HTMLElement>("[data-line]") ?? [],
    ).filter((line) => {
      if (!range.intersectsNode(line)) return false;
      // A selection often ends just before the next line. That is not in it.
      const inside = document.createRange();
      inside.selectNodeContents(line);
      if (range.compareBoundaryPoints(Range.START_TO_START, inside) > 0)
        inside.setStart(range.startContainer, range.startOffset);
      if (range.compareBoundaryPoints(Range.END_TO_END, inside) < 0)
        inside.setEnd(range.endContainer, range.endOffset);
      return inside.toString().trim();
    });
    if (lines.length === 0) return false;
    offer(
      lines,
      range.getClientRects()[0] ?? range.getBoundingClientRect(),
      by,
    );
    return true;
  }

  function letGoOfWords() {
    getSelection()?.removeAllRanges();
    setPicked(null);
  }

  function openPicked(where: "comment" | "voice" | "line") {
    if (!picked) return;
    setLine({ keys: picked.keys, quote: picked.quote });
    letGoOfWords();
    setControls(false);
    setSheet(where);
  }

  /** What people left on these lines. One tap, on the sign or on the line. */
  function openLines(keys: string[]) {
    const quote = keys
      .map((key) =>
        strip.current
          ?.querySelector(`[data-line="${key}"]`)
          ?.textContent?.trim(),
      )
      .join(" ");
    letGoOfWords();
    setLine({ keys, quote });
    setControls(false);
    setSheet("line");
    refresh();
  }

  const allHighlighted = (keys: string[]) =>
    keys.every((key) => marks.highlights.includes(key));

  /** Highlights all of these lines, or clears them if they all are. */
  function toggleHighlight(keys: string[]) {
    const on = !allHighlighted(keys);
    const changing = keys.filter(
      (key) => marks.highlights.includes(key) !== on,
    );
    setFresh(on ? changing : []);
    for (const key of changing)
      act({ type: "highlight", book: slug, anchor: anchorOf(key), on });
  }

  useEffect(() => {
    const dropped = () => {
      if (!getSelection()?.toString())
        setPicked((now) => (now?.by === "hold" ? now : null));
    };
    document.addEventListener("selectionchange", dropped);
    return () => document.removeEventListener("selectionchange", dropped);
  }, []);

  const root = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  /** The paragraph to keep in view when the text is laid out again. */
  const anchor = useRef(firstParagraph);
  const relayout = useRef(true);
  /** The side to open, when a long paragraph runs over several. */
  const wantedSide = useRef<number | null>(null);
  /** The exact letter to open, when they go to a bookmark. */
  const wantedSpot = useRef<Spot | null>(null);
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
    const sides: Measured["sides"] = {};
    let perScreen = 1;
    for (const pane of strip.current.querySelectorAll<HTMLElement>(
      "[data-pane]",
    )) {
      const index = Number(pane.dataset.pane);
      const columns = pane.firstElementChild as HTMLElement;
      const style = getComputedStyle(columns);
      perScreen = sidesPerScreen(columns);
      sides[index] = measureSides(columns, width);
      starts[index] = sides[index].starts.map(([n, side]) => [
        n,
        Math.floor(side / perScreen),
      ]);
      const gap = parseFloat(style.columnGap);
      // The last column may stop short of a full screen.
      counts[index] = Math.max(
        1,
        Math.ceil((columns.scrollWidth + gap) / width - 0.05),
      );
    }
    setMeasured({ counts, starts, sides, perScreen });

    if (!relayout.current) return;
    relayout.current = false;
    turning.current?.stop();
    const side = wantedSide.current;
    wantedSide.current = null;
    const spot = wantedSpot.current;
    wantedSpot.current = null;
    const exact =
      spot &&
      [...strip.current.querySelectorAll<HTMLElement>("[data-pane]")]
        .map((pane) =>
          screenOf(pane.firstElementChild as HTMLElement, width, spot),
        )
        .find((found) => found !== null);
    setPosition((now) => ({
      ...now,
      screen:
        typeof exact === "number"
          ? Math.min(exact, counts[now.chapter] - 1)
          : side !== null
            ? Math.min(Math.floor(side / perScreen), counts[now.chapter] - 1)
            : (starts[now.chapter]?.findLast(
                ([n]) => n <= anchor.current,
              )?.[1] ?? 0),
    }));
    setReady(true);
  }, []);

  useLayoutEffect(measure, [measure, texts, chapter, settings]);

  useEffect(() => {
    const again = () => {
      relayout.current = true;
      if (book.current)
        setBox(`${book.current.clientWidth} ${book.current.clientHeight}`);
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

  /* Bookmarks */

  /** The bookmarks on each screen of the loaded chapters, by "chapter.screen". */
  const [ribbons, setRibbons] = useState<Record<string, string[]>>({});
  const { bookmarks } = marks;
  const placeRibbons = useCallback(() => {
    if (!book.current || !strip.current) return;
    const width = book.current.clientWidth;
    const found: Record<string, string[]> = {};
    for (const pane of strip.current.querySelectorAll<HTMLElement>(
      "[data-pane]",
    ))
      for (const mark of bookmarks) {
        const at = screenOf(pane.firstElementChild as HTMLElement, width, mark);
        if (at !== null)
          (found[`${pane.dataset.pane}.${at}`] ??= []).push(mark.id);
      }
    setRibbons(found);
  }, [bookmarks]);
  useLayoutEffect(placeRibbons, [placeRibbons, measured]);

  /* The signs in the margin, by chapter */

  const [flags, setFlags] = useState<Record<string, Flag[]>>({});
  const placeFlags = useCallback(() => {
    if (!book.current || !strip.current) return;
    const width = book.current.clientWidth;
    const found: Record<string, Flag[]> = {};
    for (const pane of strip.current.querySelectorAll<HTMLElement>(
      "[data-pane]",
    ))
      found[pane.dataset.pane!] = findFlags(
        pane.firstElementChild as HTMLElement,
        width,
        spoken,
        written,
      );
    setFlags(found);
  }, [spoken, written]);
  useLayoutEffect(placeFlags, [placeFlags, measured]);

  const here = ribbons[`${chapter}.${screen}`] ?? [];
  const marked = here.length > 0;

  /** Leaves a bookmark in this page, or takes it out. */
  function toggleBookmark() {
    if (marked) {
      for (const id of here) act({ type: "deleteBookmark", book: slug, id });
      return;
    }
    const pane = strip.current?.querySelector(`[data-pane="${chapter}"]`);
    if (!pane || !book.current) return;
    const spot = spotOn(
      pane.firstElementChild as HTMLElement,
      book.current.clientWidth,
      screen,
    );
    if (spot)
      act({ type: "addBookmark", book: slug, mark: { id: newId(), ...spot } });
  }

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

  const pageOf = (n: number) =>
    Math.max(1, pages.findLastIndex((first) => first <= n) + 1);
  const paragraph =
    (measured.starts[chapter]?.find(([, at]) => at === screen) ??
      measured.starts[chapter]?.findLast(([, at]) => at < screen))?.[0] ??
    firstParagraph;
  const atEnd = chapter === last && count !== undefined && screen === count - 1;
  const page = atEnd ? pages.length : pageOf(paragraph);
  const left = texts[chapter]
    ? Math.ceil(
        wordsIn(
          texts[chapter].paragraphs.slice(
            Math.max(0, paragraph - texts[chapter].start),
          ),
        ) / wordsPerMinute,
      )
    : 0;

  /* The numbers printed on the pages. They count the pages as they are laid
     out here, one after another, like in a real book. `page` above is another
     thing: a fixed part of the text, the same for everyone, used to save how
     far they are. */

  const [paragraphs, setParagraphs] = useState<BookText["paragraphs"]>();
  const [box, setBox] = useState("");
  const layout = `${box} ${settings.size}`;
  const [counted, setCounted] = useState<{ layout: string; sides: Sides[] }>();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let gone = false;
    const get = () =>
      fetch(`/api/books/${slug}`)
        .then((response) => {
          if (!response.ok) throw new Error("The text did not load");
          return response.json();
        })
        .then(
          (text) => {
            if (!gone) setParagraphs(text);
          },
          () => {
            if (!gone) timer = setTimeout(get, 10_000);
          },
        );
    get();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [slug]);

  const numbers = useMemo(() => {
    if (counted?.layout !== layout) return null;
    /** How many pages come before each chapter. */
    const before: number[] = [];
    /** The paragraph each page begins with, or continues. */
    const firsts: number[] = [];
    counted.sides.forEach((sides, index) => {
      before.push(firsts.length);
      let n = chapters[index].start;
      let next = 0;
      for (let side = 0; side < sides.count; side++) {
        while (sides.starts[next]?.[1] < side) n = sides.starts[next++][0];
        firsts.push(
          sides.starts[next]?.[1] === side ? sides.starts[next][0] : n,
        );
      }
    });
    return { before, firsts, sides: counted.sides };
  }, [counted, layout, chapters]);

  const printed = !numbers
    ? page
    : atEnd
      ? numbers.firsts.length
      : numbers.before[chapter] + screen * measured.perScreen + 1;

  /** The printed page on which a paragraph begins. */
  function printedPageOf(n: number) {
    if (!numbers) return pageOf(n);
    const index = Math.max(
      0,
      chapters.findLastIndex(({ start }) => start <= n),
    );
    const side = numbers.sides[index].starts.findLast(([at]) => at <= n)?.[1];
    return numbers.before[index] + (side ?? 0) + 1;
  }

  function goToPrinted(picked: number) {
    if (!numbers) return goTo(pages[picked - 1]);
    const index = numbers.before.findLastIndex((count) => count < picked);
    goTo(numbers.firsts[picked - 1], {
      chapter: index,
      side: picked - 1 - numbers.before[index],
    });
  }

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

  const sendTime = useReadingTime(slug, ready && !onDevice);

  // Tell the server on the way out, so the other screens are up to date.
  useEffect(
    () => () => {
      const last = place.current;
      if (last)
        sendTime()
          .then(() => savePlace(slug, last))
          .catch(() => {});
    },
    [slug, sendTime],
  );

  /* Moving */

  /** The next or previous screen, or null if it is not there or not loaded. */
  function nextTo(by: 1 | -1): Position | null {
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
    setPicked(null);
    setControls(false);
    setMoved(true);
    const to = nextTo(by);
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

  async function goTo(
    target: number,
    exactly?: { chapter?: number; side?: number; letter?: number },
  ) {
    const index =
      exactly?.chapter ??
      chapters.findLastIndex(({ start }) => start <= target);
    try {
      if (!texts[index]) await load(index);
    } catch {
      setFailed(true);
      return;
    }
    anchor.current = target;
    wantedSide.current = exactly?.side ?? null;
    wantedSpot.current =
      exactly?.letter === undefined
        ? null
        : { paragraph: target, letter: exactly.letter };
    relayout.current = true;
    // A new strip, starting here. The layout step finds the right screen.
    setPosition({ chapter: index, screen: 0, left: 0 });
    if (index === chapter) measure();
    strip.current?.parentElement?.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      360,
    );
  }

  /** The words of a page, from every chapter that has a part of it. */
  async function textOf(n: number) {
    const from = pages[n - 1];
    const to = pages[n] ?? Infinity;
    const parts = chapters.flatMap(({ start }, index) =>
      start < to && (chapters[index + 1]?.start ?? Infinity) > from
        ? [texts[index] ?? load(index)]
        : [],
    );
    return (await Promise.all(parts))
      .flatMap(({ start, paragraphs }) =>
        paragraphs.filter(
          (p, i): p is string =>
            typeof p === "string" && start + i >= from && start + i < to,
        ),
      )
      .join(" ");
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
    // A tap beside the menu of a held line only closes it.
    if (picked?.by === "hold") return setPicked(null);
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
    const { clientX: x, clientY: y } = event;
    if (element)
      hold.current = setTimeout(() => {
        drag.current = null;
        getSelection()?.removeAllRanges();
        // Where they pressed, as a line can begin on the page before.
        const box = Array.from(element.getClientRects()).find(
          ({ top, bottom, left, right }) =>
            y >= top && y <= bottom && x >= left && x <= right,
        );
        offer([element], box ?? new DOMRect(x, y - 12, 0, 24), "hold");
      }, holdTime);
  }

  function pointerMove(event: PointerEvent) {
    const from = drag.current;
    if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) >= 8)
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
      const to = nextTo(by);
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
    if (event.pointerType === "mouse") offerSelection("mouse");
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
    const line = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-line]",
    )?.dataset.line;
    if (line && lineMarks.commented.has(line)) return openLines([line]);
    // The book may share the screen with a relay.
    const side = event.clientX / (root.current?.clientWidth || innerWidth);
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
      const onButton = target.matches("button, a");
      // With the keyboard: select some words, then press Enter.
      if (event.key === "Enter" && !onButton && offerSelection("keyboard")) {
        event.preventDefault();
        return;
      }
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
      } else if (event.key === "Escape") {
        if (picked) letGoOfWords();
        else setControls(!controls);
      }
    };
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey.current(event);
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }, []);

  /* Settling in */

  // Show the controls for a moment, then leave only the page.
  const hiding = useRef<ReturnType<typeof setTimeout>>(undefined);
  const showUntil = useRef(0);
  function hideLater() {
    clearTimeout(hiding.current);
    hiding.current = setTimeout(
      () => {
        // Not while someone is using them.
        if (root.current?.querySelector("[data-bar]:hover")) hideLater();
        else if (!root.current?.querySelector("[data-bar] :focus-visible"))
          setControls(false);
      },
      Math.max(restTime, showUntil.current - Date.now()),
    );
  }
  const startHiding = useEffectEvent(hideLater);
  useEffect(() => {
    showUntil.current = Date.now() + (firstTime ? 7000 : 3500);
    startHiding();
    return () => clearTimeout(hiding.current);
  }, [firstTime]);

  /** Where the mouse was when the controls were last on screen. */
  const rested = useRef<{ x: number; y: number }>(undefined);
  /** Moving the mouse brings the controls back. A finger taps for them. */
  function mouseMove(event: PointerEvent) {
    // A pressed button means they are selecting words or using the slider.
    if (event.pointerType !== "mouse" || event.buttons || sheet) return;
    // Locked: only a click in the middle or Escape brings them back.
    if (settings.locked) return;
    const now = { x: event.clientX, y: event.clientY };
    const from = (rested.current ??= now);
    // A click that hides them often nudges the mouse. That is not a move.
    if (!controls && Math.hypot(now.x - from.x, now.y - from.y) < 16) return;
    rested.current = now;
    setControls(true);
    hideLater();
  }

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
    <>
      <div
        ref={root}
        onPointerMove={mouseMove}
        data-theme={settings.look === "night" ? "dark" : undefined}
        className={`paper fixed inset-0 overflow-hidden text-ink select-text ${settings.look === "plain" ? "plain" : ""} ${beside ? `${styles.beside} max-lg:bottom-[50dvh] lg:right-[400px]` : ""}`}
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
          className="absolute inset-0 touch-pinch-zoom pointer-coarse:select-none"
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
                      {numbers &&
                        Array.from(
                          { length: numbers.sides[index].count },
                          (_, side) => (
                            <span
                              key={side}
                              aria-hidden
                              data-side={side}
                              data-right={side % 2 === 1 || undefined}
                              className="book-number"
                              style={{
                                left: `${(side * 100) / measured.perScreen}%`,
                                width: `${100 / measured.perScreen}%`,
                              }}
                            >
                              {numbers.before[index] + side + 1}
                            </span>
                          ),
                        )}
                      {flags[index]?.map((flag) => (
                        <LineFlag
                          key={flag.keys[0]}
                          flag={flag}
                          here={index === chapter && flag.screen === screen}
                          onOpen={openLines}
                        />
                      ))}
                      {Array.from(
                        { length: measured.counts[index] ?? 0 },
                        (_, at) => {
                          const current = index === chapter && at === screen;
                          const kept = `${index}.${at}` in ribbons;
                          return (
                            (current || kept) && (
                              <Ribbon
                                key={at}
                                book={slug}
                                screen={at}
                                marked={kept}
                                peeking={current && controls}
                              />
                            )
                          );
                        },
                      )}
                    </div>
                  ))}
                </div>
              </div>
              {paragraphs && box && !numbers && (
                <PageCounter
                  key={layout}
                  paragraphs={paragraphs}
                  chapters={chapters}
                  language={language}
                  onCounted={(sides) => setCounted({ layout, sides })}
                />
              )}
              <div aria-hidden className="book-fold" />
              <div ref={layer} aria-hidden inert className="page-turn" />
              {/* The part of the ribbon below the top bar can be tapped. */}
              <div
                data-bar
                onPointerDown={(event) => event.stopPropagation()}
                className={`absolute top-16 right-0 lg:right-1 ${controls ? "" : "pointer-events-none"}`}
              >
                <button
                  type="button"
                  aria-label={
                    marked
                      ? messages.marks.removeBookmark
                      : messages.marks.bookmarkPage
                  }
                  title={
                    marked
                      ? messages.marks.removeBookmark
                      : messages.marks.bookmarkPage
                  }
                  onFocus={() => setControls(true)}
                  onClick={toggleBookmark}
                  className="block h-16 w-11 cursor-pointer rounded-control lg:w-12"
                />
              </div>
            </div>
          </CoverMorph>
        </main>

        <p className="sr-only" role="status">
          {numbers &&
            fill(messages.book.progress, {
              page: printed,
              pages: numbers.firsts.length,
            })}
        </p>

        {picked && !sheet && (
          <MarkMenu
            key={picked.keys.join()}
            x={picked.x}
            y={picked.y}
            above={picked.above}
            highlighted={allHighlighted(picked.keys)}
            focus={picked.by === "keyboard"}
            onHighlight={() => {
              toggleHighlight(picked.keys);
              letGoOfWords();
            }}
            onComment={() => openPicked("comment")}
            onVoice={() => openPicked("voice")}
            onMore={() => openPicked("line")}
            onClose={letGoOfWords}
          />
        )}

        {problem && !sheet && (controls || problem !== "savedHere") && (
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
            {relay && (
              <button
                type="button"
                aria-label={messages.relay.teachTitle}
                title={messages.relay.teachTitle}
                aria-pressed={explaining}
                onClick={() => setExplaining(!explaining)}
                className={`${iconButton} aria-pressed:!text-accent`}
              >
                <Mic aria-hidden size={20} strokeWidth={1.5} />
              </button>
            )}
            <button
              type="button"
              aria-label={messages.marks.notesAndBookmarks}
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
              aria-label={t.lock}
              title={t.lock}
              aria-pressed={settings.locked}
              onClick={(event) => {
                // A focused button would hold the bar open. The keyboard keeps its place.
                if (event.detail) event.currentTarget.blur();
                setSettings((now) => ({ ...now, locked: !now.locked }));
                hideLater();
              }}
              className={`${iconButton} aria-pressed:!text-accent pointer-coarse:hidden`}
            >
              {settings.locked ? (
                <Lock aria-hidden size={20} strokeWidth={1.5} />
              ) : (
                <LockOpen aria-hidden size={20} strokeWidth={1.5} />
              )}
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
          {/* Comes with the menu until they have found how to mark a line, and while the buttons are locked away. A phone has no room for it above a relay. */}
          {(settings.locked || (marking && !marking.found)) && !picked && (
            <p className={`pointer-events-none absolute inset-x-6 bottom-full mx-auto w-fit ${beside ? "mb-24 max-lg:hidden" : "mb-24 lg:mb-4"} rounded-sheet border border-line bg-surface px-6 py-3 text-center text-balance shadow-float`}>
              {settings.locked
                ? t.lockHint
                : firstTime && !moved
                  ? t.hint
                  : messages.marks.markTip}
            </p>
          )}
          {/* The living book. Where the bar has no room beside the line, it stands on its edge. */}
          <button
            type="button"
            aria-label={messages.talk.title}
            title={messages.talk.title}
            aria-haspopup="dialog"
            onClick={talk}
            className={`absolute right-4 bottom-full z-10 -mb-1 w-16 cursor-pointer transition-transform duration-(--base) ease-glide hover:-translate-y-1 active:scale-[0.98] ${beside ? "" : "lg:right-6 lg:bottom-3 lg:mb-0 lg:w-20"}`}
          >
            <BookBuddy book={ending.book} />
          </button>
          <PageSlider
            chapters={chapters}
            language={language}
            pages={numbers?.firsts ?? pages}
            page={printed}
            counting={!numbers}
            onPick={goToPrinted}
          >
            {left > 1 ? fill(t.timeLeft, { minutes: left }) : t.almostDone}
          </PageSlider>
          <div className="-mt-2 flex items-start justify-between gap-1 px-4 pb-2 text-sm sm:justify-center sm:gap-2">
            <button
              type="button"
              onClick={() => setSheet("summary")}
              className="min-h-11 cursor-pointer rounded-control border border-line px-2 sm:px-3 text-left font-medium text-accent transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
            >
              {t.summary}
            </button>
            <ListenButton
              // A new one is quiet, so two voices never speak at once.
              key={sheet === "talk" ? "quiet" : "ready"}
              mood={mood}
              from={language}
              page={page}
              last={pages.length}
              textOf={textOf}
              shows={(n) =>
                measured.starts[chapter]?.some(
                  ([first, at]) => at === screen && first === pages[n - 1],
                ) ?? false
              }
              show={(n) => goTo(pages[n - 1])}
            />
            <ListenChoices
              mood={mood}
              className="flex items-center gap-4 max-sm:gap-1"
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
                    {numbers && numbers.before[index] + 1}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </Sheet>

        <Sheet
          open={sheet === "summary"}
          onClose={() => setSheet(null)}
          title={t.summary}
          closeLabel={t.closeSheet}
        >
          {sheet === "summary" && (
            <ChapterSummary
              slug={slug}
              chapters={chapters}
              current={chapter}
              textLanguage={language}
            />
          )}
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
            {showOthers
              ? messages.marks.othersShown
              : messages.marks.othersHidden}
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
                  data-theme={look === "night" ? "dark" : undefined}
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
          open={sheet === "line" || sheet === "comment" || sheet === "voice"}
          onClose={() => setSheet(null)}
          title={
            sheet === "comment"
              ? messages.marks.comment
              : sheet === "voice"
                ? messages.marks.voiceNote
                : messages.marks.thisLine
          }
          closeLabel={t.closeSheet}
        >
          {line && (
            <LineSheet
              key={`${sheet} ${line.keys[0]}`}
              quote={line.quote}
              kind={
                sheet === "comment" || sheet === "voice" ? sheet : "line"
              }
              bookLanguage={language}
              highlighted={allHighlighted(line.keys)}
              spoken={line.keys.some((key) => spoken.has(key))}
              comments={comments.filter((comment) =>
                line.keys.includes(anchorKey(comment)),
              )}
              onHighlight={() => toggleHighlight(line.keys)}
              onComment={(text) =>
                act({
                  type: "addComment",
                  book: slug,
                  comment: { ...anchorOf(line.keys[0]), id: newId(), text },
                })
              }
              onDelete={(id) => act({ type: "deleteComment", book: slug, id })}
            >
              <VoiceNotes
                autoStart={sheet === "voice"}
                notes={voiceNotes.filter((note) =>
                  line.keys.includes(anchorKey(note)),
                )}
                onAdd={(note) =>
                  act({
                    type: "addVoice",
                    book: slug,
                    note: { ...anchorOf(line.keys[0]), ...note },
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
          title={messages.marks.notesAndBookmarks}
          closeLabel={t.closeSheet}
        >
          <NotesSheet
            page={printed}
            pageOf={printedPageOf}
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
          {problem && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {messages.marks[problem]}
            </p>
          )}
          <BookmarkList
            marks={marks.bookmarks}
            marked={marked}
            chapters={chapters}
            paragraphs={paragraphs}
            language={language}
            onToggle={toggleBookmark}
            onOpen={({ paragraph, letter }) => {
              setSheet(null);
              setControls(false);
              goTo(paragraph, { letter });
            }}
            onDelete={(id) => act({ type: "deleteBookmark", book: slug, id })}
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
          {problem && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {messages.marks[problem]}
            </p>
          )}
        </Sheet>

        <TheEnd
          ending={ending}
          open={sheet === "end"}
          onClose={() => setSheet((now) => (now === "end" ? null : now))}
          onTalk={talk}
        />
        {met && (
          <TalkSheet
            book={ending.book}
            open={sheet === "talk"}
            onClose={() => setSheet(null)}
          />
        )}
      </div>
      {beside && (
        <RelayPanel
          relayId={beside.id}
          chapter={beside.chapter}
          title={chapters[beside.chapter].title}
          language={language}
          look={settings.look === "night" ? "dark" : undefined}
          onChapter={() => {
            if (chapter !== beside.chapter)
              goTo(chapters[beside.chapter].start);
          }}
          onClose={() => setExplaining(false)}
        />
      )}
    </>
  );
}
