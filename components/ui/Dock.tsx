"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { BattleIcon, LibraryIcon, ProfileIcon, ReadingIcon } from "./DockIcons";
import { useTurns } from "./useTurns";

const tabs = [
  { id: "library", href: "/library", Icon: LibraryIcon, also: "/book" },
  { id: "reading", href: "/read", Icon: ReadingIcon },
  { id: "battle", href: "/battle", Icon: BattleIcon },
  { id: "profile", href: "/profile", Icon: ProfileIcon, also: "/reader" },
] as const;

/** The main navigation. Each icon has a small movement of its own. It steps
 * aside while a Battle game is running. */
export function Dock() {
  const { messages } = useI18n();
  const path = usePathname();
  const waiting = useTurns();
  // Answer the tap at once, without waiting for the page to arrive.
  const [tapped, setTapped] = useState<{ from: string; tab: number }>();
  // Whole names only: "/reader" is not inside "/read".
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  const current = tabs.findIndex(
    (tab) => under(tab.href) || ("also" in tab && under(tab.also)),
  );
  const active = tapped?.from === path ? tapped.tab : current;

  return (
    <nav
      aria-label={messages.dock.label}
      style={{ viewTransitionName: "dock" }}
      className="in-[body:has([data-playing])]:hidden fixed inset-x-0 bottom-4 short:bottom-1 z-10 mx-auto w-fit rounded-sheet border border-line bg-surface p-1 shadow-float"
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
            prefetch
            transitionTypes={[index < current ? "back" : "forward"]}
            onNavigate={() => setTapped({ from: path, tab: index })}
            aria-current={index === current ? "page" : undefined}
            data-active={index === active || undefined}
            data-tour={id}
            className="dock-tab relative flex w-20 flex-col items-center gap-1 rounded-[12px] py-2 short:w-auto short:flex-row short:gap-2 short:px-3 text-sm font-medium text-muted transition-transform duration-(--fast) ease-glide active:scale-[0.98] data-active:text-accent sm:w-24"
          >
            <span className="relative">
              <Icon />
              {id === "reading" && (
                <span
                  aria-hidden
                  data-dot={waiting || undefined}
                  className="absolute -top-1 -right-2 size-3 scale-0 rounded-full border-2 border-surface bg-accent transition-transform duration-(--base) ease-glide data-dot:scale-100"
                />
              )}
            </span>
            {messages.dock[id]}
            {id === "reading" && waiting && (
              <span className="sr-only">{messages.relay.yourTurn}</span>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
