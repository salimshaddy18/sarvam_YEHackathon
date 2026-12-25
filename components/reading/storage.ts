"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Comment } from "./sample-book";

/** What one reader has done with one book. Kept in the browser for now. */
export type Reading = {
  page: number;
  highlights: string[];
  comments: Comment[];
  showComments: boolean;
  plain: boolean;
};

const empty: Reading = {
  page: 1,
  highlights: [],
  comments: [],
  showComments: true,
  plain: false,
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

function parse(raw: string): Reading {
  try {
    return { ...empty, ...JSON.parse(raw || "{}") };
  } catch {
    return empty;
  }
}

/**
 * The saved reading, or null while it loads. `save` returns false if the
 * browser would not store the change.
 */
export function useReading(bookId: string) {
  const key = `bookedin:reading:${bookId}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const reading = useMemo(() => (raw === null ? null : parse(raw)), [raw]);

  const save = useCallback(
    (change: (current: Reading) => Partial<Reading>) => {
      const current = parse(read(key));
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
    [key],
  );

  return [reading, save] as const;
}
