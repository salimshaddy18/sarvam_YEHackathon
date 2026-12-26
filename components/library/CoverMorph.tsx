import { ViewTransition, type ReactNode } from "react";

/** How it travels, by the type of the link. The slow ones leave the bookcase. */
const travel = {
  take: "morph take",
  turn: "morph take turn",
  default: "morph",
};

/** Lets a cover glide between two screens. Only one copy may be active. */
export function CoverMorph({
  slug,
  active = true,
  spine = false,
  children,
}: {
  slug: string;
  active?: boolean;
  /** Only its back shows, so the book turns round as it arrives. */
  spine?: boolean;
  children: ReactNode;
}) {
  return (
    <ViewTransition
      name={active ? `cover-${slug}` : undefined}
      share={spine ? travel.turn : travel}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
