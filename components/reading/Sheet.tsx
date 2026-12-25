"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./reader.module.css";

type Props = {
  label: string;
  onClose: () => void;
  /** Call `close` to slide the sheet away. */
  children: (close: () => void) => ReactNode;
};

/** A panel that slides up from the bottom of the screen. */
export function Sheet({ label, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);
  const close = () => setLeaving(true);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        // A tap on the dimmed area outside the sheet closes it.
        if (event.target === dialog.current) close();
      }}
      onAnimationEnd={(event) => {
        if (leaving && event.target === dialog.current) dialog.current.close();
      }}
      className={`${styles.sheet} ${leaving ? styles.leaving : ""} mx-auto mt-auto mb-0 max-h-[80dvh] w-full max-w-[640px] overscroll-contain rounded-t-sheet bg-surface text-ink shadow-lg backdrop:bg-ink/30`}
    >
      <div className="p-6">{children(close)}</div>
    </dialog>
  );
}
