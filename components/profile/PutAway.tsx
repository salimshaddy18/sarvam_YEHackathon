"use client";

import { X } from "lucide-react";
import { useState, useTransition } from "react";
import { putAway } from "@/app/(app)/book/actions";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** Takes a book a friend sent off your list. */
export function PutAway({
  slug,
  sender,
  title,
}: {
  slug: string;
  sender: string;
  title: string;
}) {
  const t = useI18n().messages.shareBook;
  const [failed, setFailed] = useState(false);
  const [working, start] = useTransition();
  return (
    <span className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        disabled={working}
        aria-label={fill(t.putAway, { title })}
        title={fill(t.putAway, { title })}
        onClick={() =>
          start(async () =>
            setFailed(!(await putAway(slug, sender).catch(() => false))),
          )
        }
        className="grid size-11 cursor-pointer place-items-center text-muted hover:text-ink disabled:opacity-60"
      >
        <X aria-hidden size={20} strokeWidth={1.5} />
      </button>
      {failed && (
        <span role="alert" className="w-24 text-right text-sm text-danger">
          {t.failed}
        </span>
      )}
    </span>
  );
}
