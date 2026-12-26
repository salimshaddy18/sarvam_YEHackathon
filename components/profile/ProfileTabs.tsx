"use client";

import { useSearchParams } from "next/navigation";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";

const tabs = ["you", "reading", "shelf", "friends"] as const;
type Tab = (typeof tabs)[number];

/**
 * The parts of the profile, one at a time. The open tab is in the address, so
 * links can point at it and going back returns to it.
 */
export function ProfileTabs(panels: Record<Tab, ReactNode>) {
  const t = useI18n().messages.profile.tabs;
  const wanted = useSearchParams().get("tab");
  const open = tabs.find((tab) => tab === wanted) ?? "you";
  const buttons = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const show = (tab: Tab) =>
    window.history.replaceState(
      null,
      "",
      tab === "you" ? "/profile" : `/profile?tab=${tab}`,
    );

  const onKeyDown = (event: KeyboardEvent) => {
    const now = tabs.indexOf(open);
    const next = {
      ArrowRight: (now + 1) % tabs.length,
      ArrowLeft: (now + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(tabs[next]);
    buttons.current[tabs[next]]?.focus();
  };

  return (
    <>
      <div
        role="tablist"
        aria-label={t.label}
        onKeyDown={onKeyDown}
        className="mb-8 flex border-b border-line"
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            ref={(button) => {
              buttons.current[tab] = button;
            }}
            type="button"
            role="tab"
            id={`tab-${tab}`}
            aria-selected={tab === open}
            aria-controls={`panel-${tab}`}
            tabIndex={tab === open ? 0 : -1}
            onClick={() => show(tab)}
            className="group relative min-h-12 flex-auto cursor-pointer px-1 text-sm font-medium whitespace-nowrap text-muted aria-selected:text-accent sm:flex-none sm:px-6 sm:text-base"
          >
            {t[tab]}
            <span
              aria-hidden
              className="absolute inset-x-0 -bottom-px h-0.5 scale-x-0 bg-accent transition-transform duration-(--base) ease-glide group-aria-selected:scale-x-100"
            />
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab}
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          hidden={tab !== open}
          // The line under the tabs is enough above the first part.
          className="rise [&>section:first-child]:border-t-0 [&>section:first-child]:pt-0"
        >
          {panels[tab]}
        </div>
      ))}
    </>
  );
}
