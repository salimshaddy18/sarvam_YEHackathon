"use client";

import { Lock, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isLegend, type Award, type Special } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import arena from "./arena.module.css";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { chirp } from "./sound";

// For browsers that do not let us store anything.
const memory = new Map<string, string[]>();

/** The achievements this person has already been told about on this device. */
function told(key: string, won: string[]) {
  let known = memory.get(key);
  try {
    const kept = localStorage.getItem(key);
    if (kept !== null) known = kept.split(",");
  } catch {}
  // The first time here, the old ones are not news.
  if (!known) tell(key, (known = won));
  return known;
}

function tell(key: string, known: string[]) {
  memory.set(key, known);
  try {
    localStorage.setItem(key, known.join());
  } catch {}
}

/** Says so when an achievement unlocks, one at a time, wherever you are in Battle. */
export function Unlocks({
  awards,
  user,
  hold = false,
}: {
  awards: Award[];
  user: string;
  /** Wait: something bigger is on the screen. */
  hold?: boolean;
}) {
  const [now, setNow] = useState<Special>();

  useEffect(() => {
    // No awards at all means they could not be loaded.
    if (!awards.length) return;
    const key = `battle-unlocked-${user}`;
    const won = awards.filter(({ have, need }) => have >= need).map(({ emote }) => emote);
    const known = told(key, won);
    const next = won.find((emote) => !known.includes(emote));
    if (!next || hold || now) return;
    const show = () => {
      // Nobody is looking, so wait until they are back.
      if (document.hidden) return;
      tell(key, [...told(key, won), next]);
      setNow(next);
    };
    const timer = setTimeout(show, 600);
    document.addEventListener("visibilitychange", show);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", show);
    };
  }, [awards, user, hold, now]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 top-4 z-50 mx-auto max-w-[400px] xl:right-6 xl:top-auto xl:bottom-6 xl:mr-0"
    >
      {now && <Unlocked key={now} emote={now} onDone={() => setNow(undefined)} />}
    </div>
  );
}

/** A locked shadow slides in, rattles, and breaks open into its character. */
function Unlocked({ emote, onDone }: { emote: Special; onDone: () => void }) {
  const t = useI18n().messages.battle;
  const [open, setOpen] = useState(false);
  const legend = isLegend(emote);

  useEffect(() => {
    // The lock breaks one second into its sound.
    const rattle = setTimeout(() => chirp("unlock"), 0);
    const burst = setTimeout(() => {
      setOpen(true);
      chirp(emote);
      navigator.vibrate?.([40, 40, 120]);
    }, 1000);
    return () => {
      clearTimeout(rattle);
      clearTimeout(burst);
    };
  }, [emote]);

  return (
    <div
      data-open={open || undefined}
      onAnimationEnd={(event) => event.target === event.currentTarget && onDone()}
      className={`pointer-events-auto relative flex items-center gap-4 rounded-sheet border-2 border-accent bg-surface p-3 pr-12 shadow-float ${css.notice}`}
    >
      {open && (
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[inherit]">
          <span className={`absolute inset-y-0 left-0 w-1/3 bg-highlight ${css.shine}`} />
        </span>
      )}
      <span className={`relative grid shrink-0 place-items-center ${legend ? "size-28" : "size-24"}`}>
        {open ? (
          <>
            <span aria-hidden className={`absolute inset-0 rounded-full border-4 border-accent ${css.ring}`} />
            <Scraps count={legend ? 40 : 20} far={legend ? 180 : 110} />
            <span className={`size-full ${css.free}`}>
              <EmoteArt kind={emote} live className="size-full" />
            </span>
          </>
        ) : (
          <span aria-hidden className={`grid size-full place-items-center ${css.rattle}`}>
            <EmoteArt kind={emote} className={`col-start-1 row-start-1 size-full ${arena.shadow}`} />
            <span className="z-10 col-start-1 row-start-1 grid size-11 place-items-center rounded-full bg-accent text-on-accent">
              <Lock size={24} strokeWidth={1.5} />
            </span>
          </span>
        )}
      </span>
      <span className="relative min-w-0">
        <span className="block text-sm font-medium text-accent">{t.awardUnlocked}</span>
        <Link
          href="/profile?tab=awards"
          transitionTypes={["forward"]}
          className={`mt-1 block font-serif text-section font-medium text-balance after:absolute after:-inset-3 ${open ? css.stamp : "opacity-0"}`}
        >
          {t.awards[emote].name}
        </Link>
        <span className={`mt-1 block text-sm text-muted ${open ? "" : "opacity-0"}`}>
          {fill(legend ? t.newLegend : t.newEmote, { emote: t.reactions[emote] })}
        </span>
      </span>
      <button
        type="button"
        aria-label={t.closeNotice}
        onClick={onDone}
        className="absolute top-0 right-0 grid size-11 place-items-center text-muted"
      >
        <X aria-hidden size={20} strokeWidth={1.5} />
      </button>
    </div>
  );
}
