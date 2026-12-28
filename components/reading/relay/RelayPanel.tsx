"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId } from "react";
import type { Language } from "@/lib/i18n/languages";
import { useI18n } from "@/lib/i18n/client";
import { Explain } from "./Explain";

/**
 * The teacher's turn, next to the open book instead of over it: on the right
 * on wide screens, below on phones. The pages can still be turned.
 */
export function RelayPanel({
  relayId,
  chapter,
  title,
  language,
  look,
  onChapter,
  onClose,
}: {
  relayId: string;
  chapter: number;
  /** The name of the chapter to explain. */
  title: string;
  /** The language the book is written in. */
  language: Language;
  look?: "dark";
  /** Opens that chapter in the book. */
  onChapter: () => void;
  onClose: () => void;
}) {
  const { messages } = useI18n();
  const t = messages.relay;
  const router = useRouter();
  const id = useId();

  return (
    <aside
      aria-labelledby={id}
      data-theme={look}
      className="fixed inset-x-0 bottom-0 z-10 flex h-[50dvh] flex-col border-t border-line bg-surface text-ink transition-transform duration-(--slow) ease-glide lg:top-0 lg:left-auto lg:h-auto lg:w-[400px] lg:border-t-0 lg:border-l starting:translate-y-full lg:starting:translate-x-full lg:starting:translate-y-0"
    >
      <div className="flex items-center justify-between gap-4 py-1 pr-3 pl-6 lg:py-3">
        <h2 id={id} className="min-w-0 font-serif font-medium lg:text-section">
          {t.teachTitle}
        </h2>
        <button
          type="button"
          aria-label={messages.reader.closeSheet}
          onClick={onClose}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:text-ink"
        >
          <X aria-hidden size={20} strokeWidth={1.5} />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-6">
        <button
          type="button"
          lang={language}
          onClick={onChapter}
          className="min-h-11 cursor-pointer text-left font-serif font-medium text-accent"
        >
          {title}
        </button>
        <p className="text-muted max-lg:hidden">{t.teachHelp}</p>
        <Explain
          relayId={relayId}
          chapter={chapter}
          onSent={() => router.push(`/read/relay/${relayId}`)}
        />
      </div>
    </aside>
  );
}
