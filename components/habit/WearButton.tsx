"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { wearEmblem } from "@/components/card/actions";
import { Button, buttonStyle } from "@/components/ui/Button";
import type { RewardEmblem } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";

/** Puts a reward on the cover of their own book, or takes them to make one. */
export function WearButton({
  emblem,
  made,
  onLeave,
}: {
  emblem: RewardEmblem;
  /** Whether they have made their own book yet. */
  made: boolean;
  onLeave: () => void;
}) {
  const { messages } = useI18n();
  const t = messages.habit;
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const [busy, start] = useTransition();

  if (!made)
    return (
      <Link
        href="/welcome"
        onNavigate={onLeave}
        className={`w-full ${buttonStyle("primary")}`}
      >
        {messages.card.make}
      </Link>
    );
  return (
    <>
      {state === "done" ? (
        <Link
          href="/profile"
          onNavigate={onLeave}
          className={`w-full ${buttonStyle("primary")}`}
        >
          {t.seeBook}
        </Link>
      ) : (
        <Button
          type="button"
          className="w-full"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const saved = await wearEmblem(emblem).catch(() => false);
              setState(saved ? "done" : "failed");
            })
          }
        >
          {t.wear}
        </Button>
      )}
      <p
        role="status"
        className={`mt-2 text-sm ${state === "failed" ? "text-danger" : "text-muted"}`}
      >
        {state === "done" ? t.worn : state === "failed" ? t.wearFailed : ""}
      </p>
    </>
  );
}
