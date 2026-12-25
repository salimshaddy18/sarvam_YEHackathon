import type { ReactNode } from "react";

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-section font-medium">{title}</h2>
      <ul className="mt-2 divide-y divide-line">{children}</ul>
    </section>
  );
}
