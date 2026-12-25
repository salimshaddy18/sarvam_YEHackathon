"use client";

import { useShelf } from "@/components/reading/storage";
import { buttonStyle } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

export function FavouriteButton({
  username,
  author,
}: {
  username: string;
  author: string;
}) {
  const t = useI18n().messages.profile;
  const [shelf, save] = useShelf(username);
  const on = shelf?.authors.includes(author) ?? false;
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={!shelf}
      onClick={() =>
        save((now) => ({
          authors: on
            ? now.authors.filter((other) => other !== author)
            : [...now.authors, author],
        }))
      }
      className={`mt-6 aria-pressed:border-accent aria-pressed:text-accent ${buttonStyle("quiet")}`}
    >
      {on ? t.isFavourite : t.addFavourite}
    </button>
  );
}
