import type { ReactNode } from "react";
import { LanguagePicker } from "@/components/ui/LanguagePicker";

/** A small page for people who are not logged in, with one thing to do. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-[448px] px-6 py-4">
      <div className="flex items-center justify-between">
        <p className="font-serif text-section font-medium text-accent">
          BookedIn
        </p>
        <LanguagePicker />
      </div>
      {children}
    </main>
  );
}
