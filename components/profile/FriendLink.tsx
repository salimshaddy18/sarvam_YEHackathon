"use client";

import { Link2 } from "lucide-react";
import { useState } from "react";
import { db } from "@/components/reading/db";
import { buttonStyle } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

/** A link to send to a friend anywhere. Opening it makes you two friends. */
export function FriendLink() {
  const { friendLink: t, shareBook } = useI18n().messages;
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<"working" | "copied" | "failed" | "">(
    "",
  );

  async function share() {
    setStatus("working");
    const result = await db()
      ?.rpc("my_friend_link")
      .then(
        (answer) => answer,
        () => null,
      );
    if (!result?.data) return setStatus("failed");
    const link = `${location.origin}/friend/${result.data}`;
    // Some browsers refuse to share or copy. Then the link itself is there.
    setUrl(link);
    setStatus("");
    // Phones have their own list of apps to share with. Computers copy.
    if (navigator.share && matchMedia("(pointer: coarse)").matches)
      return navigator.share({ text: t.share, url: link }).catch(() => {});
    await navigator.clipboard?.writeText(link).then(
      () => setStatus("copied"),
      () => {},
    );
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={status === "working"}
        onClick={share}
        className={`w-full gap-2 sm:w-auto ${buttonStyle("quiet")}`}
      >
        <Link2 aria-hidden size={20} strokeWidth={1.5} />
        {t.button}
      </button>
      <p className="mt-2 text-sm text-pretty text-muted">{t.hint}</p>
      {url && (
        <input
          readOnly
          aria-label={t.button}
          value={url}
          onFocus={(event) => event.target.select()}
          className="mt-3 h-12 w-full rounded-control border border-line bg-surface px-4 text-sm"
        />
      )}
      <p
        role="status"
        className={`text-sm not-empty:mt-2 ${status === "failed" ? "text-danger" : "text-muted"}`}
      >
        {(status === "copied" || status === "failed") && shareBook[status]}
      </p>
    </div>
  );
}
