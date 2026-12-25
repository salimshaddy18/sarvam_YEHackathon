import type { Card, Ink } from "@/lib/card";
import { EmblemArt, FrameArt } from "./CoverArt";

const cloth: Record<Ink, string> = {
  green: "bg-accent text-on-accent",
  black: "bg-ink text-paper",
  sepia: "bg-muted text-paper",
};

/**
 * The reader as a cloth-bound book: a title made from their answers, the
 * cover they designed, and their name as the author. It fits any width.
 */
export function ReaderBook({
  card,
  title,
  name,
}: {
  card: Card;
  title: string;
  name: string;
}) {
  return (
    <div className="@container relative">
      <div
        aria-hidden
        className="absolute inset-y-1 right-0 w-3 translate-x-1.5 rounded-r-[2px] border border-line bg-surface"
      />
      <div
        className={`relative aspect-[322/380] overflow-hidden rounded-cover transition-colors duration-(--base) ${cloth[card.ink]}`}
      >
        {/* The groove where the cover bends. */}
        <span
          aria-hidden
          className="absolute inset-y-0 left-[5%] w-px bg-current opacity-40"
        />
        <div className="absolute inset-y-0 right-0 aspect-[300/380]">
          <FrameArt
            frame={card.frame}
            className="absolute inset-0 size-full opacity-80"
          />
          <div className="absolute inset-x-[13%] top-[17%] bottom-[13%] flex flex-col items-center text-center">
            <EmblemArt emblem={card.emblem} className="w-[28cqw] shrink-0" />
            <p className="my-auto line-clamp-4 max-w-full shrink-0 py-[1cqw] font-serif text-[7.5cqw] leading-[1.3] font-medium text-balance break-words">
              {title}
            </p>
            <p className="line-clamp-2 max-w-full shrink-0 border-t-[3px] border-double border-current px-2 pt-[2cqw] font-serif text-[max(12px,5cqw)] leading-[1.4] break-words">
              {name}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
