import type { ReactNode } from "react";
import { FrameArt } from "@/components/card/CoverArt";
import { frames } from "@/lib/card";

const cloths = [
  "bg-accent text-on-accent",
  "bg-[color-mix(in_srgb,var(--accent)_25%,var(--surface))] text-ink",
  "bg-surface text-ink",
];

/** The theme colour, its tint and plain paper, taken in turn. */
export const clothOf = (index: number) => cloths[index % cloths.length];

/** A small cloth-bound book with anything stamped on its cover. */
export function ClothBook({
  index = 0,
  className = "",
  children,
}: {
  index?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`relative grid aspect-[300/380] shrink-0 place-items-center overflow-hidden rounded-cover ${clothOf(index)} ${className}`}
    >
      <FrameArt
        frame={frames[index % frames.length]}
        className="absolute inset-0 size-full opacity-60"
      />
      <span className="relative">{children}</span>
    </span>
  );
}
