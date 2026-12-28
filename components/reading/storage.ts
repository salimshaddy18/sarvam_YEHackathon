"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * A line in a book: the paragraph's number (as in `data-n`) and the sentence
 * inside it, both counting from 0. Screen sizes do not change these.
 */
export type Anchor = { paragraph: number; sentence: number };

export const anchorKey = (a: Anchor) => `${a.paragraph}.${a.sentence}`;

/** Who wrote it. Missing on your own. */
export type Writer = { id: string; name: string };

export type Comment = Anchor & { id: string; text: string; by?: Writer };
/** The recording itself is kept in `audio.ts`, under the same id. */
export type VoiceNote = Anchor & {
  id: string;
  seconds: number;
  /** What was said, or empty until it has been written out. */
  transcript: string;
  by?: Writer;
};
export type Note = { id: string; paragraph: number; text: string };
/** A place in a book: a paragraph, and how many letters into it. */
export type Spot = { paragraph: number; letter: number };
/** A bookmarked page, by the first letter that was on it. */
export type PageMark = Spot & { id: string };
export type Review = { rating: number; text: string };

/** What one reader has done with one book. */
export type Marks = {
  highlights: string[];
  comments: Comment[];
  voiceNotes: VoiceNote[];
  notes: Note[];
  bookmarks: PageMark[];
  liked: boolean;
  review: Review | null;
};

export const noMarks: Marks = {
  highlights: [],
  comments: [],
  voiceNotes: [],
  notes: [],
  bookmarks: [],
  liked: false,
  review: null,
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string) {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function parse<T extends object>(raw: string, empty: T): T {
  try {
    return { ...empty, ...JSON.parse(raw || "{}") };
  } catch {
    return empty;
  }
}

/**
 * A small object kept in the browser until Supabase has tables for it. The
 * value is null while it loads, and `save` returns false if the browser would
 * not store the change. `empty` must be the same object on every render.
 */
export function useStored<T extends object>(key: string, empty: T) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const value = useMemo(
    () => (raw === null ? null : parse(raw, empty)),
    [raw, empty],
  );

  const save = useCallback(
    (change: (current: T) => Partial<T>) => {
      const current = parse(read(key), empty);
      try {
        window.localStorage.setItem(
          key,
          JSON.stringify({ ...current, ...change(current) }),
        );
      } catch {
        return false;
      }
      listeners.forEach((listener) => listener());
      return true;
    },
    [key, empty],
  );

  return [value, save] as const;
}

/** Changes every key that belongs to this person, on this device. */
function eachKey(username: string, change: (key: string) => void) {
  try {
    Object.keys(window.localStorage)
      .filter((key) => /^bookedin:/.test(key) && key.endsWith(`:${username}`))
      .forEach(change);
  } catch {
    // Without storage there is nothing to change.
  }
}

/**
 * Keeps drafts and unsaved notes with someone who changes their username.
 * ponytail: only on this device. Keep them under the account's id if people
 * start renaming themselves while another device holds unsaved notes.
 */
export const renameOnDevice = (was: string, now: string) =>
  was !== now &&
  eachKey(was, (key) => {
    const kept = window.localStorage.getItem(key);
    if (kept)
      window.localStorage.setItem(`${key.slice(0, -was.length)}${now}`, kept);
    window.localStorage.removeItem(key);
  });

/** Leaves nothing of a deleted account behind. */
export const forgetDevice = (username: string) =>
  eachKey(username, (key) => window.localStorage.removeItem(key));
