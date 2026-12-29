import type { Card } from "@/lib/card";
import css from "./cloth.module.css";
import { EmblemArt, FrameArt } from "./CoverArt";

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
    <div data-ink={card.ink} className={`@container ${css.book}`}>
      <div className={css.body}>
        <span aria-hidden className={css.shadow} />
        <span aria-hidden className={css.ribbon} />
        <span aria-hidden className={css.foot} />
        <span aria-hidden className={css.side} />
        <div className={`aspect-[336/380] ${css.cover}`}>
          <div
            className={`absolute inset-y-0 right-0 aspect-[300/380] ${css.stamped}`}
          >
            <FrameArt
              frame={card.frame}
              className="absolute inset-0 size-full opacity-80"
            />
            <div className="absolute inset-x-[13%] top-[17%] bottom-[13%] flex flex-col items-center text-center">
              <EmblemArt emblem={card.emblem} className="w-[28cqw] shrink-0" />
              <p className="my-auto line-clamp-4 max-w-full shrink-0 py-[1cqw] font-serif text-[7.5cqw] leading-[1.3] font-medium text-balance break-words">
                {title}
              </p>
              <p className="line-clamp-2 max-w-full shrink-0 border-t-[3px] border-double border-current px-2 pt-[2cqw] font-serif text-[max(14px,5cqw)] leading-[1.4] break-words">
                {name}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
