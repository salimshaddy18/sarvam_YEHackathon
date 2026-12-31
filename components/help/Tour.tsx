"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { EmblemArt } from "@/components/card/CoverArt";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** What the tour points at, in order. Each part of the page carries its name
 * in `data-tour`. */
const stops = [
  "search",
  "language",
  "lamp",
  "reading",
  "battle",
  "profile",
  "help",
] as const;
type Stop = (typeof stops)[number];

export const find = (stop: Stop) =>
  document.querySelector<HTMLElement>(`[data-tour="${stop}"]`);

/** Space around the part that stays lit, and between it and the words. */
const margin = 4;
const gap = 16;
const widest = 344;

type Place = { at: number; box: DOMRect | null };

/**
 * A walk through the app: one part at a time stays lit while a card says what
 * it is for. The page underneath cannot be tapped until it ends.
 */
export function Tour({ onEnd }: { onEnd: () => void }) {
  const t = useI18n().messages.help;
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const onward = useRef<HTMLButtonElement>(null);
  // Only what is on the page now.
  const [shown] = useState(() => stops.filter((stop) => find(stop)));
  // It begins with a welcome, before the first stop.
  const [now, setNow] = useState<Place>({ at: -1, box: null });
  const [before, setBefore] = useState<Place | null>(null);

  const look = (at: number) =>
    (at >= 0 && find(shown[at])?.getBoundingClientRect()) || null;

  function go(at: number) {
    if (at >= shown.length) return dialog.current?.close();
    if (at >= 0)
      find(shown[at])?.scrollIntoView({ block: "center", behavior: "instant" });
    setBefore(now);
    setNow({ at, box: look(at) });
  }

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => onward.current?.focus(), [now.at]);

  useEffect(() => {
    const again = () => setNow(({ at }) => ({ at, box: look(at) }));
    addEventListener("resize", again);
    addEventListener("scroll", again, { passive: true });
    return () => {
      removeEventListener("resize", again);
      removeEventListener("scroll", again);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `shown` never changes
  }, []);

  const { title, text } = t.steps[now.at < 0 ? "welcome" : shown[now.at]];
  const last = now.at === shown.length - 1;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={onEnd}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" && !last) go(now.at + 1);
        if (event.key === "ArrowLeft" && now.at >= 0) go(now.at - 1);
      }}
      className="fixed inset-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent text-ink backdrop:bg-transparent"
    >
      {before && before.at !== now.at && (
        <Shade key={before.at} box={before.box} leaving />
      )}
      <Shade key={now.at} box={now.box} />
      <div
        style={beside(now.box)}
        className={`absolute flex flex-col overflow-y-auto rounded-sheet border border-line bg-surface p-6 shadow-float ${now.box ? "" : "inset-0 m-auto h-fit max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[400px] text-center"}`}
      >
        <div key={now.at} className="rise">
          {now.at < 0 && (
            <EmblemArt emblem="lamp" className="mx-auto mb-2 w-16 text-accent" />
          )}
          <h2
            id={`${id}-title`}
            className="font-serif text-section font-medium text-balance"
          >
            {title}
          </h2>
          <p id={`${id}-text`} className="mt-2 text-pretty">
            {text}
          </p>
        </div>
        {now.at < 0 ? (
          <div className="mt-6 grid gap-2">
            <Button ref={onward} type="button" onClick={() => go(0)}>
              {t.start}
            </Button>
            <Skip onClick={() => dialog.current?.close()}>{t.skip}</Skip>
          </div>
        ) : (
          <>
            <p className="mt-4 text-sm text-muted tabular-nums">
              {fill(t.step, { step: now.at + 1, steps: shown.length })}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
              {!last && (
                <Skip
                  onClick={() => dialog.current?.close()}
                  className="mr-auto -ml-3"
                >
                  {t.skip}
                </Skip>
              )}
              {now.at > 0 && (
                <Button
                  type="button"
                  variant="quiet"
                  className="px-4!"
                  onClick={() => go(now.at - 1)}
                >
                  {t.back}
                </Button>
              )}
              <Button
                ref={onward}
                type="button"
                className="px-4!"
                onClick={() => go(now.at + 1)}
              >
                {last ? t.done : t.next}
              </Button>
            </div>
          </>
        )}
      </div>
      {/* The buttons keep the focus, so say what changed. */}
      <p role="status" className="sr-only">
        {now.at >= 0 && `${title}. ${text}`}
      </p>
    </dialog>
  );
}

/** Where the card goes: on the side of the lit part with more room. */
function beside(box: DOMRect | null): CSSProperties | undefined {
  if (!box) return;
  const { clientWidth: wide, clientHeight: tall } = document.documentElement;
  const width = Math.min(widest, wide - 2 * gap);
  const middle = box.left + box.width / 2 - width / 2;
  const left = Math.max(gap, Math.min(middle, wide - width - gap));
  const below = tall - box.bottom;
  const maxHeight = Math.max(below, box.top) - margin - 2 * gap;
  return below >= box.top
    ? { left, width, maxHeight, top: box.bottom + margin + gap }
    : { left, width, maxHeight, bottom: tall - box.top + margin + gap };
}

/** The page dimmed, all but one part of it. */
function Shade({ box, leaving }: { box: DOMRect | null; leaving?: boolean }) {
  return (
    <div
      aria-hidden
      style={
        box
          ? {
              left: box.left - margin,
              top: box.top - margin,
              width: box.width + 2 * margin,
              height: box.height + 2 * margin,
            }
          : undefined
      }
      className={`tour-shade absolute transition-opacity duration-(--base) ease-glide starting:opacity-0 ${box ? "tour-lit rounded-sheet" : "inset-0"} ${leaving ? "opacity-0" : ""}`}
    />
  );
}

function Skip({
  onClick,
  className = "",
  children,
}: {
  onClick: () => void;
  className?: string;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-12 cursor-pointer rounded-control px-3 font-medium text-muted hover:text-ink ${className}`}
    >
      {children}
    </button>
  );
}
