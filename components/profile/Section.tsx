import type { ReactNode } from "react";

/**
 * One part of the profile. On wide screens the title stands under the reader's
 * book and the content under their name, so every part lines up.
 */
export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-16 gap-y-4 border-t border-line py-8 md:grid-cols-[300px_1fr]"
    >
      <h2 id={id} className="font-serif text-section font-medium">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
