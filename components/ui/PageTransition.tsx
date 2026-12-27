import { ViewTransition, type ReactNode } from "react";

const motion = {
  forward: "page-forward",
  back: "page-back",
  default: "page",
};

/**
 * Wraps a whole page, so it leaves and arrives smoothly. Links choose the
 * direction with transitionTypes={["forward"]} or {["back"]}. Without one, the
 * page simply fades.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={motion} exit={motion} default="none">
      {children}
    </ViewTransition>
  );
}
