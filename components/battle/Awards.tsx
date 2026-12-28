"use client";

import { Check, Lock } from "lucide-react";
import type { Award } from "@/lib/battle/shared";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import { useAct } from "./useAct";

function Bar({ part, className = "" }: { part: number; className?: string }) {
  return (
    <span aria-hidden className={`block h-1 overflow-hidden rounded-full bg-line ${className}`}>
      <span className="block h-full origin-left bg-accent" style={{ transform: `scaleX(${part})` }} />
    </span>
  );
}

const part = ({ have, need }: Award) => Math.min(1, have / need);

/** Every achievement on a card of its own. Anyone can watch the emote it unlocks. */
export function Awards({
  awards,
  guest,
}: {
  awards: Award[];
  /** Guests can look, but only accounts unlock anything. */
  guest: boolean;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const { perform, as } = useAct();
  const number = new Intl.NumberFormat(localeOf(language));
  const won = awards.filter((award) => part(award) === 1).length;

  return (
    <section aria-labelledby="awards" className="pb-8">
      <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-4">
        <div>
          <h2 id="awards" className="font-serif text-title font-medium">
            {t.awardsTitle}
          </h2>
          <p className="mt-1 text-muted">{guest ? t.awardsGuest : t.awardsAbout}</p>
        </div>
        {!guest && (
          <p className="w-full sm:w-64">
            <span className="font-serif text-section font-medium text-accent tabular-nums">
              {fill(t.progress, { have: won, need: awards.length })}
            </span>
            <Bar part={won / awards.length} className="mt-2" />
          </p>
        )}
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {/* The ones already won come first, then the nearest. */}
        {awards
          .toSorted((a, b) => part(b) - part(a))
          .map((award) => {
            const { emote, have, need } = award;
            const open = part(award) === 1;
            const seen = as(emote);
            const Mark = open ? Check : Lock;
            return (
              <li
                key={emote}
                className={`relative flex min-w-0 flex-col items-center rounded-sheet border bg-surface px-3 pt-6 pb-4 text-center ${open ? "border-accent" : "border-line"}`}
              >
                <span
                  className={`absolute top-3 right-3 grid size-6 place-items-center rounded-full ${open ? "bg-accent text-on-accent" : "text-muted"}`}
                >
                  <Mark role="img" aria-label={open ? t.unlocked : t.locked} size={16} strokeWidth={1.5} />
                </span>
                <button
                  type="button"
                  aria-label={t.reactions[emote]}
                  onClick={() => perform(emote, emote)}
                  className={`size-24 cursor-pointer ${css.trophy}`}
                >
                  <EmoteArt
                    key={seen.key}
                    live={seen.live}
                    kind={emote}
                    className={`size-full ${open || seen.live ? "" : "opacity-40 grayscale"}`}
                  />
                </button>
                <h3 className="mt-4 font-serif text-section font-medium text-balance">{t.awards[emote].name}</h3>
                <p className="mt-1 mb-4 text-sm text-balance text-muted">{t.awards[emote].how}</p>
                {!open && !guest && (
                  <p className="mt-auto w-full text-sm text-muted tabular-nums">
                    {fill(t.progress, { have: number.format(have), need: number.format(need) })}
                    <Bar part={part(award)} className="mt-1" />
                  </p>
                )}
              </li>
            );
          })}
      </ul>
      <p className="mt-6 text-center text-sm text-muted">{t.awardsSoon}</p>
    </section>
  );
}
