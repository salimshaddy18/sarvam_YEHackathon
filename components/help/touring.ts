import { useSyncExternalStore } from "react";

// Whether the tour is on the screen or about to be, so that other news waits.
let touring = false;
const listeners = new Set<() => void>();

export function setTouring(next: boolean) {
  if (touring === next) return;
  touring = next;
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};

export const useTouring = () =>
  useSyncExternalStore(
    subscribe,
    () => touring,
    () => false,
  );

// Kept on the device, for each reader. The set is for browsers that do not let
// us store anything.
const seen = new Set<string>();
const keyOf = (reader: string) => `bookedin:tour:${reader}`;

export function hasSeenTour(reader: string) {
  try {
    if (localStorage.getItem(keyOf(reader))) return true;
  } catch {}
  return seen.has(reader);
}

export function markTourSeen(reader: string) {
  seen.add(reader);
  try {
    localStorage.setItem(keyOf(reader), "1");
  } catch {}
}
