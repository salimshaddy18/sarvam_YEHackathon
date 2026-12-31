"use client";

import { ChevronDown, CircleQuestionMark, Compass } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { useI18n } from "@/lib/i18n/client";
import { hasSeenTour, markTourSeen, setTouring } from "./touring";
import { find, Tour } from "./Tour";

const questions = [
  "speak",
  "languages",
  "relay",
  "play",
  "friends",
  "own",
  "streak",
  "guest",
] as const;

/** The tour points at parts of the Library, so it always starts there. */
const start = "/library";
/** Time for the page to settle before the tour measures it. */
const settle = 600;

/**
 * The question mark in the corner: answers, and the tour of the app. The tour
 * starts by itself once, the first time a reader comes to the Library.
 */
export function Help({ reader }: { reader: string }) {
  const { messages } = useI18n();
  const t = messages.help;
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (path !== start || (!asked && hasSeenTour(reader))) return;
    setTouring(true);
    let timer: ReturnType<typeof setTimeout>;
    // On a slow connection the page is still grey shapes at first.
    const begin = () => {
      if (find("search")) setRunning(true);
      else timer = setTimeout(begin, settle);
    };
    timer = setTimeout(begin, settle);
    return () => {
      clearTimeout(timer);
      setRunning(false);
      setTouring(false);
    };
  }, [path, asked, reader]);

  function end() {
    markTourSeen(reader);
    setRunning(false);
    setAsked(false);
    setTouring(false);
  }

  return (
    <>
      <button
        type="button"
        data-tour="help"
        aria-label={t.title}
        title={t.title}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        style={{ viewTransitionName: "help" }}
        className="in-[body:has([data-playing])]:hidden fixed right-4 bottom-28 z-10 grid size-12 cursor-pointer place-items-center rounded-full border border-line bg-surface text-accent shadow-float transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98] sm:bottom-6 lg:right-6 short:bottom-2"
      >
        <CircleQuestionMark aria-hidden size={24} strokeWidth={1.5} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.title}
        closeLabel={messages.reader.closeSheet}
      >
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setAsked(true);
            if (path !== start) router.push(start);
          }}
          className="flex w-full cursor-pointer items-center gap-4 rounded-control border border-line p-4 text-left transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
        >
          <Compass
            aria-hidden
            size={24}
            strokeWidth={1.5}
            className="shrink-0 text-accent"
          />
          <span>
            <span className="block font-medium">{t.tour}</span>
            <span className="block text-sm text-muted">{t.tourHint}</span>
          </span>
        </button>
        <h3 className="mt-8 mb-2 text-sm font-medium text-muted">
          {t.questions}
        </h3>
        {questions.map((id) => (
          // Opening one closes the others.
          <details key={id} name="help" className="group border-b border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium hover:text-accent [&::-webkit-details-marker]:hidden">
              {t.faq[id].question}
              <ChevronDown
                aria-hidden
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-muted transition-transform duration-(--base) ease-glide group-open:-scale-y-100"
              />
            </summary>
            <p className="pb-4 text-pretty">{t.faq[id].answer}</p>
          </details>
        ))}
      </Sheet>
      {running && <Tour onEnd={end} />}
    </>
  );
}
