"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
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
  className = "min-h-11 cursor-pointer text-sm font-medium text-danger",
}: {
  label: string;
  title?: string;
  /** What will be lost. */
  text: string;
  /** The way back. */
  keep: string;
  /** False, or an error, means that it did not work. */
  onYes: () => unknown;
  className?: string;
}) {
  const { messages } = useI18n();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [working, start] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFailed(false);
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
          {failed && (
            <p role="alert" className="mt-4 text-danger">
              {messages.authErrors.failed}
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
                  setFailed(false);
                  try {
                    if ((await onYes()) === false) setFailed(true);
                    else setOpen(false);
                  } catch (error) {
                    unstable_rethrow(error);
                    setFailed(true);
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
