"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * A panel over the page: from the bottom on phones, from the right on wide
 * screens. With `centred` it stands in the middle. Escape, the close button and a tap outside all close it.
 */
export function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  centred = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  centred?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      className={`sheet ${centred ? "centred" : ""} border-line bg-surface text-ink shadow-float`}
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-4 py-3 pr-3 pl-6">
          <h2 id={id} className="font-serif text-section font-medium">
            {title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:text-ink"
          >
            <X aria-hidden size={20} strokeWidth={1.5} />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-6">
          {children}
        </div>
      </div>
    </dialog>
  );
}
