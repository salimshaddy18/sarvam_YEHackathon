"use client";

import {
  Ellipsis,
  Highlighter,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

/** What to do with the words they picked, right beside them. */
export function MarkMenu({
  x,
  y,
  highlighted,
  focus,
  onHighlight,
  onComment,
  onMore,
  onClose,
}: {
  /** The middle of the menu, and its top. */
  x: number;
  y: number;
  highlighted: boolean;
  /** Opened with the keyboard, so that is where they go on. */
  focus: boolean;
  onHighlight: () => void;
  onComment: () => void;
  onMore: () => void;
  onClose: () => void;
}) {
  const t = useI18n().messages.marks;
  const choices: [string, LucideIcon, () => void][] = [
    [highlighted ? t.removeHighlight : t.highlight, Highlighter, onHighlight],
    [t.comment, MessageSquare, onComment],
    [t.more, Ellipsis, onMore],
  ];

  return (
    <div
      role="group"
      aria-label={t.thisLine}
      // Its width depends on the language, and it must stay on the screen.
      ref={(menu) => {
        menu?.style.setProperty("--half", `${menu.offsetWidth / 2 + 8}px`);
      }}
      // Pressing a button must not let go of the selected words.
      onPointerDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
      style={{
        left: `clamp(var(--half), ${x}px, calc(100vw - var(--half)))`,
        top: y,
      }}
      className="fixed z-20 flex w-max max-w-[calc(100vw-16px)] -translate-x-1/2 divide-x divide-line overflow-hidden rounded-control border border-line bg-surface shadow-float transition-opacity duration-(--base) ease-glide starting:opacity-0"
    >
      {choices.map(([label, Icon, onClick], index) => (
        <button
          key={index}
          type="button"
          autoFocus={focus && index === 0}
          onClick={onClick}
          className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-left sm:px-3 text-sm font-medium text-accent -outline-offset-2 hover:bg-paper"
        >
          <Icon aria-hidden size={18} strokeWidth={1.5} className="shrink-0" />
          {label}
        </button>
      ))}
    </div>
  );
}
