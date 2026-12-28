import { Lock } from "lucide-react";
import { EmblemArt } from "@/components/card/CoverArt";
import { Section } from "@/components/profile/Section";
import { formatUnit } from "@/lib/i18n/format";
import type { ReadingDay } from "@/lib/habit";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { earnedRewards, rewards } from "@/lib/streak";

/** Every streak reward: the ones they have, and what the others take. */
export async function RewardRow({ days }: { days: ReadingDay[] }) {
  const [language, messages] = await Promise.all([
    getLanguage(),
    getMessages(),
  ]);
  const t = messages.habit;
  const earned = earnedRewards(days).map(({ emblem }) => emblem);
  return (
    <Section id="streak-rewards" title={t.rewards}>
      <p className="text-pretty text-muted">{t.rewardsHint}</p>
      <ul className="mt-6 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5">
        {rewards.map(({ emblem, days }) => {
          const has = earned.includes(emblem);
          return (
            <li key={emblem} className="min-w-0 text-center">
              <EmblemArt
                emblem={emblem}
                className={`mx-auto w-16 ${has ? "text-accent" : "text-muted/60"}`}
              />
              <p className="mt-2 font-medium break-words">
                {messages.card.emblems[emblem]}
              </p>
              <p className="flex items-center justify-center gap-1 text-sm text-muted">
                {!has && (
                  <Lock
                    aria-hidden
                    size={16}
                    strokeWidth={1.5}
                    className="shrink-0"
                  />
                )}
                {has
                  ? t.rewardEarned
                  : fill(t.run, { days: formatUnit(days, "day", language) })}
              </p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
