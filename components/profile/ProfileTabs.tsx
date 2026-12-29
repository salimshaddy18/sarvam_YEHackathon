"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

const tabs = ["you", "reading", "shelf", "friends", "awards", "theme"] as const;
type Tab = (typeof tabs)[number];

/**
 * The parts of the profile, one at a time. The open tab is in the address, so
 * links can point at it and going back returns to it.
 */
export function ProfileTabs({
  requests,
  ...panels
}: Record<Tab, ReactNode> & {
  /** People waiting for you to accept them. */
  requests: number;
}) {
  const { profile, battle } = useI18n().messages;
  const names: Record<Tab, string> & { label: string } = {
    ...profile.tabs,
    awards: battle.awardsTitle,
    theme: profile.theme.title,
  };
  const wanted = useSearchParams().get("tab");
  const open = tabs.find((tab) => tab === wanted) ?? "you";
  const buttons = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  // On a tablet the tabs can be wider than the screen, so bring the open one in.
  useEffect(() => {
    const button = buttons.current[open];
    const row = button?.parentElement;
    if (row)
      row.scrollLeft =
        button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
  }, [open]);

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
      {/* The first part has the reader's name as its heading. */}
      {open !== "you" && <h1 className="sr-only">{names[open]}</h1>}
      <div
        role="tablist"
        aria-label={names.label}
        onKeyDown={onKeyDown}
        className="relative mb-8 grid grid-cols-3 border-b border-line sm:flex sm:overflow-x-auto sm:[scrollbar-width:none]"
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
            className="group relative min-h-12 min-w-0 flex-none cursor-pointer px-1 text-sm -outline-offset-2 font-medium break-words sm:whitespace-nowrap text-muted aria-selected:text-accent sm:px-4 sm:text-base md:px-6"
          >
            {names[tab]}
            {tab === "friends" && requests > 0 && (
              <span className="ml-2 inline-grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-sm leading-5 text-on-accent">
                <span aria-hidden>{requests}</span>
                <span className="sr-only">
                  {fill(profile.requestCount, { count: requests })}
                </span>
              </span>
            )}
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-0.5 scale-x-0 bg-accent transition-transform duration-(--base) ease-glide group-aria-selected:scale-x-100"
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
