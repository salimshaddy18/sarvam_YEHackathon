"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Streak } from "@/app/api/streak/route";
import { ReaderBook } from "@/components/card/ReaderBook";
import { EmblemArt } from "@/components/card/CoverArt";
import { Sheet } from "@/components/ui/Sheet";
import { titleOf } from "@/lib/card";
import { formatUnit } from "@/lib/i18n/format";
import { addDays, today } from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { useNextReward } from "./useNextReward";
import { WearButton } from "./WearButton";

/** What this device has already told this reader. */
type Told = { day: string; rewards: string[] };

/** Time for the last minute of reading to be saved. */
const pause = 1200;
const noticeTime = 8000;
/** A reward earned on another device is still news for this long. */
const newsDays = 7;

// For browsers that do not let us store anything.
const memory = new Map<string, Told>();

function readTold(key: string): Told {
  try {
    const kept = JSON.parse(localStorage.getItem(key) ?? "null");
    if (kept) return { day: "", rewards: [], ...kept };
  } catch {}
  return memory.get(key) ?? { day: "", rewards: [] };
}

function tell(key: string, told: Told) {
  memory.set(key, told);
  try {
    localStorage.setItem(key, JSON.stringify(told));
  } catch {}
}

/**
 * Once a day, when today's reading counts: a short word about the run, or a
 * reward. It waits until they come out of the book, so it never interrupts the
 * reading, and stays out of Battle.
 */
export function StreakMoment({ user }: { user: string }) {
  const path = usePathname();
  const quiet = path.startsWith("/battle");
  const [streak, setStreak] = useState<Streak | null>(null);
  const [show, setShow] = useState<"notice" | "reward" | null>(null);

  useEffect(() => {
    const key = `bookedin:streak:${user}`;
    if (quiet || readTold(key).day === today()) return;
    let gone = false;
    const timer = setTimeout(async () => {
      const answer: Streak | null = await fetch("/api/streak", {
        cache: "no-store",
      })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null);
      if (gone || !answer) return;
      const told = readTold(key);
      const news = answer.earned.filter(
        ({ emblem, on }) =>
          !told.rewards.includes(emblem) && on > addDays(answer.day, -newsDays),
      );
      tell(key, {
        day: answer.day,
        rewards: answer.earned.map(({ emblem }) => emblem),
      });
      if (news.length === 0 && answer.run < 2) return;
      setStreak(answer);
      setShow(news.length > 0 ? "reward" : "notice");
    }, pause);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [path, quiet, user]);

  useEffect(() => {
    if (show !== "notice") return;
    const timer = setTimeout(() => setShow(null), noticeTime);
    return () => clearTimeout(timer);
  }, [show]);

  return (
    <>
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-4 z-30 mx-auto max-w-[400px]"
      >
        {show === "notice" && streak && !quiet && (
          <Notice streak={streak} onClose={() => setShow(null)} />
        )}
      </div>
      <Reward
        streak={streak}
        open={show === "reward" && !quiet}
        onClose={() => setShow(null)}
      />
    </>
  );
}

function Notice({ streak, onClose }: { streak: Streak; onClose: () => void }) {
  const { language, messages } = useI18n();
  const t = messages.habit;
  const next = useNextReward(streak.next);
  return (
    <div className="rise pointer-events-auto relative flex items-center gap-4 rounded-sheet border border-line bg-surface p-4 pr-12 shadow-float">
      <EmblemArt
        emblem={streak.next?.emblem ?? "crown"}
        className="w-12 shrink-0 text-accent"
      />
      <div className="min-w-0">
        <Link
          href="/profile?tab=reading"
          onNavigate={onClose}
          className="block font-serif text-section font-medium after:absolute after:inset-0"
        >
          {fill(t.run, { days: formatUnit(streak.run, "day", language) })}
        </Link>
        <p className="mt-1 text-sm text-muted">{next ?? t.todayCounts}</p>
      </div>
      <button
        type="button"
        aria-label={messages.reader.closeSheet}
        onClick={onClose}
        className="absolute top-0 right-0 z-10 grid size-11 cursor-pointer place-items-center text-muted"
      >
        <X aria-hidden size={20} strokeWidth={1.5} />
      </button>
    </div>
  );
}

/** The new emblem, already on the cover of their own book. */
function Reward({
  streak,
  open,
  onClose,
}: {
  streak: Streak | null;
  open: boolean;
  onClose: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.habit;
  const next = useNextReward(streak?.next ?? null);
  const won = streak?.earned.at(-1);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t.rewardTitle}
      closeLabel={messages.reader.closeSheet}
    >
      {open && streak && won && (
        <div className="text-center">
          <div aria-hidden className="rise mx-auto w-48">
            <ReaderBook
              card={{ ...streak.card, emblem: won.emblem }}
              title={titleOf(streak.card, messages.card)}
              name={streak.name}
            />
          </div>
          <p className="mt-6 font-serif text-title font-medium text-balance text-accent">
            {fill(t.run, { days: formatUnit(won.days, "day", language) })}
          </p>
          <p className="mt-2 text-pretty">
            {fill(t.rewardText, { reward: messages.card.emblems[won.emblem] })}
          </p>
          <div className="mt-6">
            <WearButton
              emblem={won.emblem}
              made={streak.card.made}
              onLeave={onClose}
            />
          </div>
          {next && <p className="mt-4 text-sm text-muted">{next}</p>}
        </div>
      )}
    </Sheet>
  );
}
