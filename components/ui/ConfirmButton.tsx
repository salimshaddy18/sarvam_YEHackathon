"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "./Button";
import { Sheet } from "./Sheet";

/** For what cannot be undone: it asks first, and staying is the main button. */
export function ConfirmButton({
  label,
  title = label,
  text,
  keep,
  onYes,
  children,
  className = "min-h-11 cursor-pointer text-sm font-medium text-danger",
}: {
  label: string;
  title?: string;
  /** What will be lost. */
  text: string;
  /** The way back. */
  keep: string;
  /**
   * False, or an error, means that it did not work. A text says what is wrong.
   */
  onYes: () => unknown;
  /** Something to fill in first, such as a password. */
  children?: ReactNode;
  className?: string;
}) {
  const { messages } = useI18n();
  const sorry = messages.authErrors.failed;
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState("");
  const [working, start] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFailed("");
          setOpen(true);
        }}
        className={className}
      >
        {label}
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        closeLabel={messages.reader.closeSheet}
      >
        <div className="text-left">
          <p className="break-words">{text}</p>
          {children}
          {failed && (
            <p role="alert" className="mt-4 text-danger">
              {failed}
            </p>
          )}
          <div className="mt-6 grid gap-3">
            <Button type="button" onClick={() => setOpen(false)}>
              {keep}
            </Button>
            <button
              type="button"
              disabled={working}
              onClick={() =>
                start(async () => {
                  setFailed("");
                  try {
                    const answer = await onYes();
                    if (typeof answer === "string") setFailed(answer);
                    else if (answer === false) setFailed(sorry);
                    else setOpen(false);
                  } catch (error) {
                    unstable_rethrow(error);
                    setFailed(sorry);
                  }
                })
              }
              className="min-h-12 cursor-pointer font-medium text-danger disabled:opacity-60"
            >
              {label}
            </button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
