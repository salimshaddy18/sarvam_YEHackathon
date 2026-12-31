"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
} from "react";
import { setLanguage } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";
import { languages, type Language } from "@/lib/i18n/languages";

const codes = Object.keys(languages) as Language[];

export function LanguagePicker() {
  const { language, messages } = useI18n();
  const [picked, setPicked] = useOptimistic(language);
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  // Each name needs a font of its own, so they wait until someone looks.
  const [met, setMet] = useState(false);
  if (open && !met) setMet(true);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  // Once the menu can take focus, start on the language in use.
  useEffect(() => {
    if (open) items.current[codes.indexOf(picked)]?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on opening
  }, [open]);

  function choose(code: Language) {
    setOpen(false);
    button.current?.focus();
    if (code === picked) return;
    startTransition(async () => {
      setPicked(code);
      await setLanguage(code);
    });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    const at = items.current.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const to = {
      ArrowDown: (at + 1) % codes.length,
      ArrowUp: (at - 1 + codes.length) % codes.length,
      Home: 0,
      End: codes.length - 1,
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      items.current[to]?.focus();
    } else if (event.key === "Escape") {
      setOpen(false);
      button.current?.focus();
    } else if (event.key === "Tab") setOpen(false);
  }

  return (
    <div
      ref={box}
      onKeyDown={onKeyDown}
      data-tour="language"
      className="relative z-20 text-sm font-medium"
    >
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-11 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface px-3 transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98]"
      >
        <Languages
          aria-hidden
          size={20}
          strokeWidth={1.5}
          className="text-muted max-[359px]:hidden"
        />
        <span className="sr-only">{messages.common.language}: </span>
        <span lang={picked}>{languages[picked]}</span>
        <ChevronDown
          aria-hidden
          size={16}
          strokeWidth={1.5}
          className={`text-muted transition-transform duration-(--base) ease-glide ${open ? "-scale-y-100" : ""}`}
        />
      </button>
      <div
        role="menu"
        aria-label={messages.common.language}
        inert={!open}
        className={`absolute top-full right-0 mt-2 max-h-[60dvh] min-w-44 overflow-y-auto overscroll-contain rounded-control border border-line bg-surface p-1 shadow-float transition duration-(--base) ease-glide ${open ? "" : "pointer-events-none -translate-y-2 opacity-0"}`}
      >
        {met && codes.map((code, index) => (
          <button
            key={code}
            ref={(element) => {
              items.current[index] = element;
            }}
            type="button"
            role="menuitemradio"
            aria-checked={code === picked}
            lang={code}
            tabIndex={-1}
            onClick={() => choose(code)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-[6px] px-3 text-left hover:bg-paper focus-visible:bg-paper aria-checked:text-accent"
          >
            {languages[code]}
            {code === picked && (
              <Check aria-hidden size={16} strokeWidth={1.5} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
