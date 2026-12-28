"use client";

import { Check } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/client";
import {
  colourBars,
  paletteCookie,
  paletteOf,
  palettes,
  type Palette,
} from "@/lib/theme";

const page = () => document.documentElement;
const now = () => paletteOf(page().dataset.palette);

function onChange(changed: () => void) {
  const watcher = new MutationObserver(changed);
  watcher.observe(page(), { attributeFilter: ["data-palette"] });
  return () => watcher.disconnect();
}

function choose(palette: Palette) {
  document.cookie = `${paletteCookie}=${palette}; path=/; max-age=31536000; samesite=lax`;
  page().dataset.palette = palette;
  colourBars();
}

// A few books on a shelf, in the colours of the theme.
const spines = [
  "h-14 bg-accent/25",
  "h-16 bg-muted",
  "h-20 bg-accent transition-transform duration-(--base) ease-glide group-has-checked:-translate-y-3",
  "h-12 border border-line bg-surface",
  "h-16 bg-highlight",
];

/** The colours of the whole app, each shown as a small room with books. */
export function ThemePicker({ saved }: { saved: Palette }) {
  const t = useI18n().messages.profile.theme;
  const picked = useSyncExternalStore(onChange, now, () => saved);

  return (
    <section aria-labelledby="theme" className="pb-8">
      <h2 id="theme" className="font-serif text-title font-medium">
        {t.title}
      </h2>
      <p id="theme-about" className="mt-1 max-w-[60ch] text-muted">
        {t.about}
      </p>
      <div
        role="radiogroup"
        aria-labelledby="theme"
        aria-describedby="theme-about"
        className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-5"
      >
        {palettes.map((palette) => (
          <label
            key={palette}
            // Always in its own colours, whatever the page is wearing.
            data-palette={palette}
            className="group relative flex cursor-pointer items-center gap-4 rounded-sheet border border-line bg-paper p-4 text-ink outline-accent transition-transform duration-(--fast) ease-glide active:scale-[0.98] has-checked:border-accent has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-4 lg:flex-col lg:items-stretch"
          >
            <input
              type="radio"
              name="palette"
              value={palette}
              checked={palette === picked}
              onChange={() => choose(palette)}
              className="sr-only"
            />
            <span
              aria-hidden
              className="flex h-24 w-24 shrink-0 items-end justify-center gap-1 border-b-4 border-line lg:w-auto"
            >
              {spines.map((spine) => (
                <span key={spine} className={`w-4 rounded-t-[2px] ${spine}`} />
              ))}
            </span>
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2 font-serif text-section font-medium lg:min-h-12 lg:text-base">
              {t.names[palette]}
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-full border border-muted text-on-accent group-has-checked:border-accent group-has-checked:bg-accent"
              >
                <Check size={16} strokeWidth={1.5} className="opacity-0 group-has-checked:opacity-100" />
              </span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
