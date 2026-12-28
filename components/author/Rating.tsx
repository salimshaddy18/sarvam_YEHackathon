import { Star } from "lucide-react";
import { localeOf } from "@/lib/i18n/format";
import type { Language } from "@/lib/i18n/languages";

/** "★ 4.5 out of 5". */
export function Rating({
  value,
  outOf,
  language,
  large = false,
}: {
  value: number;
  /** The words after the number. */
  outOf: string;
  language: Language;
  large?: boolean;
}) {
  const number = new Intl.NumberFormat(localeOf(language), {
    maximumFractionDigits: 1,
  }).format(value);
  return (
    <span className="inline-flex items-center gap-2">
      <Star
        aria-hidden
        size={large ? 24 : 16}
        strokeWidth={1.5}
        className="shrink-0 fill-accent text-accent"
      />
      <span>
        <span
          className={`font-serif font-medium ${large ? "text-title" : "text-base"}`}
        >
          {number}
        </span>{" "}
        <span className="text-sm text-muted">{outOf}</span>
      </span>
    </span>
  );
}
