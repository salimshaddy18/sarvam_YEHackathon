"use client";

import { useShelf } from "@/components/reading/shelf";
import { buttonStyle } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

export function FavouriteButton({
  username,
  onDevice,
  author,
}: {
  username: string;
  onDevice: boolean;
  author: string;
}) {
  const t = useI18n().messages.profile;
  const { shelf, act } = useShelf(username, onDevice);
  const on = shelf?.authors.includes(author) ?? false;
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={!shelf}
      onClick={() => act({ type: "author", author, on: !on })}
      className={`mt-6 aria-pressed:border-accent aria-pressed:text-accent ${buttonStyle("quiet")}`}
    >
      {on ? t.isFavourite : t.addFavourite}
    </button>
  );
}
