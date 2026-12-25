"use client";

import { BookOpen, CircleUser, LibraryBig, Swords } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type PointerEvent } from "react";
import { useI18n } from "@/lib/i18n/client";

const tabs = [
  { id: "library", href: "/library", Icon: LibraryBig, also: "/book" },
  { id: "reading", href: "/read", Icon: BookOpen },
  { id: "battle", href: "/battle", Icon: Swords },
  { id: "profile", href: "/profile", Icon: CircleUser },
] as const;

const reach = 120;
const growth = 0.5;

/** The main navigation. Icons swell under the mouse, like the dock on a Mac. */
export function Dock() {
  const { messages } = useI18n();
  const path = usePathname();
  const icons = useRef<(HTMLSpanElement | null)[]>([]);
  const active = tabs.findIndex(
    (tab) =>
      path.startsWith(tab.href) || ("also" in tab && path.startsWith(tab.also)),
  );

  function swell(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const icon of icons.current) {
      const box = icon?.parentElement?.getBoundingClientRect();
      if (!icon || !box) continue;
      const distance = Math.abs(event.clientX - (box.left + box.width / 2));
      const near = Math.max(0, 1 - distance / reach);
      icon.style.transform = `translateY(${-8 * near}px) scale(${1 + growth * near})`;
    }
  }

  function settle() {
    for (const icon of icons.current) if (icon) icon.style.transform = "";
  }

  return (
    <nav
      aria-label={messages.dock.label}
      onPointerMove={swell}
      onPointerLeave={settle}
      style={{ viewTransitionName: "dock" }}
      className="fixed inset-x-0 bottom-4 z-10 mx-auto w-fit rounded-sheet border border-line bg-surface p-1 shadow-float"
    >
      <div className="relative grid grid-cols-4">
        {active >= 0 && (
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-1/4 rounded-[12px] bg-paper transition-transform duration-(--base) ease-glide"
            style={{ transform: `translateX(${active * 100}%)` }}
          />
        )}
        {tabs.map(({ id, href, Icon }, index) => (
          <Link
            key={id}
            href={href}
            aria-current={index === active ? "page" : undefined}
            className={`relative flex w-20 flex-col items-center gap-1 rounded-[12px] py-2 text-sm font-medium sm:w-24 ${index === active ? "text-accent" : "text-muted"}`}
          >
            <span
              ref={(element) => {
                icons.current[index] = element;
              }}
              className="origin-bottom transition-transform duration-(--fast) ease-glide"
            >
              <Icon aria-hidden size={24} strokeWidth={1.5} />
            </span>
            {messages.dock[id]}
          </Link>
        ))}
      </div>
    </nav>
  );
}
