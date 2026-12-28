"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

type Option = { value: string; label: string; lang?: string };

/** Space between the button and its list, and between the list and the screen edge. */
const gap = 8;

/**
 * One choice from a list, in the app's own look instead of the browser's. The
 * list is a popover, so a sheet it sits in never cuts it off.
 */
export function Select({
  label,
  value,
  options,
  onChange,
  disabled,
  className = "",
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const chosen = options.find((option) => option.value === value);

  const items = () =>
    Array.from(
      list.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [],
    );

  function show() {
    const box = list.current;
    const from = button.current?.getBoundingClientRect();
    if (!box || !from) return;
    const below = window.innerHeight - from.bottom - 2 * gap;
    const above = from.top - 2 * gap;
    const up = below < 220 && above > below;
    box.style.minWidth = `${from.width}px`;
    box.style.maxWidth = `${window.innerWidth - 2 * gap}px`;
    box.style.maxHeight = `${Math.min(up ? above : below, 360)}px`;
    box.style.top = up ? "auto" : `${from.bottom + gap}px`;
    box.style.bottom = up ? `${window.innerHeight - from.top + gap}px` : "auto";
    box.showPopover();
    const most = window.innerWidth - box.offsetWidth - gap;
    box.style.left = `${Math.max(gap, Math.min(from.left, most))}px`;
    const at = options.findIndex((option) => option.value === value);
    items()[Math.max(at, 0)]?.focus();
  }

  // The list does not follow its button, so it closes when the page moves.
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (
        event.type === "scroll" &&
        list.current?.contains(event.target as Node)
      )
        return;
      list.current?.hidePopover();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function choose(next: string) {
    list.current?.hidePopover();
    button.current?.focus();
    if (next !== value) onChange(next);
  }

  function onListKeyDown(event: KeyboardEvent) {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = {
      ArrowDown: Math.min(at + 1, all.length - 1),
      ArrowUp: Math.max(at - 1, 0),
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      all[to]?.focus();
    } else if (event.key === "Tab") {
      list.current?.hidePopover();
      button.current?.focus();
    } else if (event.key.length === 1 && event.key !== " ") {
      // Typing the start of a name goes to it.
      const last = typed.current;
      const text =
        event.timeStamp - last.at < 700 ? last.text + event.key : event.key;
      typed.current = { text, at: event.timeStamp };
      const found = options.findIndex((option) =>
        option.label.toLocaleLowerCase().startsWith(text.toLocaleLowerCase()),
      );
      all[found]?.focus();
    }
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label}: ${chosen?.label ?? ""}`}
        onClick={() => (open ? list.current?.hidePopover() : show())}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show();
        }}
        className={`inline-flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 text-left text-ink transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-[0.98] disabled:cursor-default disabled:opacity-60 ${className}`}
      >
        <span lang={chosen?.lang} className="truncate">
          {chosen?.label}
        </span>
        <ChevronDown
          aria-hidden
          size={16}
          strokeWidth={1.5}
          className={`shrink-0 text-muted transition-transform duration-(--base) ease-glide ${open ? "-scale-y-100" : ""}`}
        />
      </button>
      <div
        ref={list}
        id={id}
        popover="auto"
        role="listbox"
        aria-label={label}
        onToggle={(event) => setOpen(event.newState === "open")}
        onKeyDown={onListKeyDown}
        className="select-list fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-control border border-line bg-surface p-1 text-sm font-medium text-ink shadow-float"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === value}
            lang={option.lang}
            tabIndex={-1}
            onClick={() => choose(option.value)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-[6px] px-3 py-2 text-left hover:bg-paper focus-visible:bg-paper aria-selected:text-accent"
          >
            {option.label}
            {option.value === value && (
              <Check
                aria-hidden
                size={16}
                strokeWidth={1.5}
                className="shrink-0"
              />
            )}
          </button>
        ))}
      </div>
    </>
  );
}
