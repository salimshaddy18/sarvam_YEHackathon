import { Check, Lock } from "lucide-react";
import type { Award } from "@/lib/battle/shared";
import { fill } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { EmoteArt } from "./Emote";
import css from "./fun.module.css";

/** Every achievement, with the emote it unlocks. */
export function Awards({
  awards,
  guest,
  t,
}: {
  awards: Award[];
  /** Guests can look, but only accounts unlock anything. */
  guest: boolean;
  t: Messages["battle"];
}) {
  return (
    <section className="@container mt-8">
      <h3 className="font-serif text-section font-medium">{t.awardsTitle}</h3>
      <p className="mt-1 text-sm text-muted">{guest ? t.awardsGuest : t.awardsAbout}</p>
      <ul className="mt-4 grid gap-x-16 gap-y-4 @xl:grid-cols-2">
        {awards.map(({ emote, have, need }) => {
          const open = have >= need;
          return (
            <li key={emote} className={`flex items-center gap-4 ${css.tile}`}>
              <span className="relative shrink-0">
                <EmoteArt
                  kind={emote}
                  className={`size-16 ${open ? "" : "opacity-40 grayscale"}`}
                />
                <span
                  className={`absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border border-line ${open ? "bg-highlight text-ink" : "bg-surface text-muted"}`}
                >
                  {open ? (
                    <Check role="img" aria-label={t.unlocked} size={16} strokeWidth={1.5} />
                  ) : (
                    <Lock role="img" aria-label={t.locked} size={16} strokeWidth={1.5} />
                  )}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{t.awards[emote].name}</span>
                <span className="block text-sm text-muted">
                  {t.awards[emote].how}
                </span>
                {!open && !guest && (
                  <span className="mt-1 flex items-center gap-2 text-sm text-muted tabular-nums">
                    <span
                      aria-hidden
                      className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-line"
                    >
                      <span
                        className="block h-full origin-left bg-accent"
                        style={{ transform: `scaleX(${have / need})` }}
                      />
                    </span>
                    {fill(t.progress, { have, need })}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-muted">{t.awardsSoon}</p>
    </section>
  );
}
