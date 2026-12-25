import { ViewTransition, type ReactNode } from "react";

/** Lets a cover glide between two screens. Only one copy may be active. */
export function CoverMorph({
  slug,
  active = true,
  children,
}: {
  slug: string;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <ViewTransition
      name={active ? `cover-${slug}` : undefined}
      share="morph"
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
