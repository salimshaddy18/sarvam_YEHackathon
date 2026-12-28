"use client";

import { useState } from "react";
import type { Award, Special } from "@/lib/battle/shared";
import { localeOf } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import css from "./arena.module.css";
import { EmoteArt } from "./Emote";
import { useAct } from "./useAct";

/** The special emotes on a shelf. The ones still to be won are shadows. */
export function TrophyShelf({ awards, guest }: { awards: Award[]; guest: boolean }) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const number = new Intl.NumberFormat(localeOf(language));
  const [chosen, setChosen] = useState<Special>();
  const { perform, as } = useAct();
  const award = awards.find(({ emote }) => emote === chosen);

  return (
    <section className="border-t border-line px-6 py-16">
      <div className="mx-auto max-w-[960px]">
        <h2 className="font-serif text-title font-medium">{t.arena.trophies}</h2>
        <p className="mt-1 text-muted">{guest ? t.awardsGuest : t.awardsAbout}</p>
        <ul className={`mt-8 grid grid-cols-4 gap-x-2 gap-y-6 px-2 lg:grid-cols-7 ${css.shelf}`}>
          {awards.map(({ emote, have, need }) => {
            const open = have >= need;
            const seen = as(emote);
            return (
              <li key={emote}>
                <button
                  type="button"
                  aria-pressed={chosen === emote}
                  aria-label={`${t.awards[emote].name}. ${open ? t.unlocked : t.locked}`}
                  onClick={() => {
                    setChosen(emote);
                    perform(emote, emote);
                  }}
                  className={`mx-auto block aspect-square w-full max-w-28 cursor-pointer ${css.trophy}`}
                >
                  <EmoteArt
                    key={seen.key}
                    live={seen.live}
                    kind={emote}
                    className={`size-full ${open || seen.live ? "" : css.shadow}`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
        <div role="status" className="mt-8 min-h-16 text-center">
          {award && (
            <>
              <p className="font-serif text-section font-medium">{t.awards[award.emote].name}</p>
              <p className="text-muted">
                {award.have >= award.need ? t.arena.yours : t.awards[award.emote].how}
                {award.have < award.need && !guest && (
                  <span className="ml-2 whitespace-nowrap tabular-nums">({fill(t.progress, { have: number.format(award.have), need: number.format(award.need) })})</span>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
