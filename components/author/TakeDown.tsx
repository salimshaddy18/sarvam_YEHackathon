"use client";

import { useState, useTransition } from "react";
import { takeDownBook } from "@/app/(app)/author/desk/actions";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** Asks first, because it cannot be undone. */
export function TakeDown({ slug, title }: { slug: string; title: string }) {
  const { messages } = useI18n();
  const t = messages.author;
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [working, startWorking] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 cursor-pointer text-sm font-medium text-danger"
      >
        {t.takeDown}
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.takeDown}
        closeLabel={messages.reader.closeSheet}
      >
        <p className="break-words">{fill(t.takeDownAsk, { title })}</p>
        {failed && (
          <p role="alert" className="mt-4 text-danger">
            {t.notSaved}
          </p>
        )}
        <div className="mt-6 grid gap-3">
          <Button type="button" onClick={() => setOpen(false)}>
            {t.keep}
          </Button>
          <button
            type="button"
            disabled={working}
            onClick={() =>
              startWorking(async () => {
                const gone = await takeDownBook(slug).catch(() => false);
                setFailed(!gone);
                if (gone) setOpen(false);
              })
            }
            className="min-h-12 cursor-pointer font-medium text-danger disabled:opacity-60"
          >
            {t.takeDown}
          </button>
        </div>
      </Sheet>
    </>
  );
}
