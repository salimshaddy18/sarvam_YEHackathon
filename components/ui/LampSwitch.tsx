"use client";

import { useRef, useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/client";
import { colourBars, themeCookie, type Theme } from "@/lib/theme";
import styles from "./lamp.module.css";

const page = () => document.documentElement;
const isDark = () => page().dataset.theme === "dark";

function onChange(changed: () => void) {
  const watcher = new MutationObserver(changed);
  watcher.observe(page(), { attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}

let running: ViewTransition | undefined;

/** A tube light that lights the page. Off is dark mode. */
export function LampSwitch({ theme }: { theme: Theme }) {
  const t = useI18n().messages.common;
  const button = useRef<HTMLButtonElement>(null);
  const dark = useSyncExternalStore(onChange, isDark, () => theme === "dark");

  function flip() {
    const next: Theme = isDark() ? "light" : "dark";
    document.cookie = `${themeCookie}=${next}; path=/; max-age=31536000; samesite=lax`;
    const apply = () => {
      page().dataset.theme = next;
      colourBars();
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !document.startViewTransition || !button.current)
      return apply();

    // The light spreads from the tube, wherever it hangs.
    const { left, width, top } = button.current.getBoundingClientRect();
    page().style.setProperty("--lamp-x", `${left + width / 2}px`);
    page().style.setProperty("--lamp-y", `${top + 29}px`);
    page().dataset.lamp = next === "light" ? "on" : "off";
    const mine = document.startViewTransition(apply);
    running = mine;
    // A skipped one is fine: the theme has still changed.
    mine.ready.catch(() => {});
    mine.finished
      .catch(() => {})
      .then(() => {
        if (running === mine) delete page().dataset.lamp;
      });
  }

  return (
    <button
      ref={button}
      type="button"
      role="switch"
      data-tour="lamp"
      aria-checked={!dark}
      aria-label={t.lamp}
      title={dark ? t.lampOn : t.lampOff}
      onClick={flip}
      className={`lamp ${styles.lamp} relative -mt-4 h-14 w-18 shrink-0 cursor-pointer self-start rounded-control transition-transform duration-(--fast) ease-glide active:translate-y-0.5 sm:w-44`}
    >
      <span aria-hidden className={`${styles.wire} left-[18%]`} />
      <span aria-hidden className={`${styles.wire} right-[18%]`} />
      <span aria-hidden className={styles.tube}>
        <span className={styles.lit} />
      </span>
    </button>
  );
}
