import type { ReactNode } from "react";
import { EmoteArt } from "@/components/battle/Emote";
import type { Crew } from "@/lib/battle/shared";

/**
 * A place with nothing in it yet: a character, what will appear here, and at
 * most one thing to do. `tall` is for a whole screen, the other for a section.
 */
export function EmptyState({
  kind,
  title,
  text,
  tall = false,
  page = false,
  children,
}: {
  kind: Crew;
  title?: string;
  text: string;
  tall?: boolean;
  /** Nothing else is on the page, so the title is its heading. */
  page?: boolean;
  children?: ReactNode;
}) {
  const Title = page ? "h1" : "h2";
  return (
    <div
      className={
        tall
          ? "mx-auto flex max-w-120 flex-col items-center py-8 text-center"
          : "flex items-center gap-4"
      }
    >
      <EmoteArt kind={kind} live className={tall ? "size-32" : "size-20 shrink-0"} />
      <div className={tall ? "mt-4" : "min-w-0"}>
        {title && <Title className="font-serif text-section font-medium text-balance">{title}</Title>}
        <p className="text-pretty text-muted">{text}</p>
        {children && <div className={tall ? "mt-6" : "mt-3"}>{children}</div>}
      </div>
    </div>
  );
}
