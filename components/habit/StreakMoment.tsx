"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Streak } from "@/app/api/streak/route";
import { ReaderBook } from "@/components/card/ReaderBook";
import { EmblemArt } from "@/components/card/CoverArt";
import { useTouring } from "@/components/help/touring";
import { buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { titleOf } from "@/lib/card";
import { formatUnit } from "@/lib/i18n/format";
import { addDays, today } from "@/lib/habit";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { useNextReward } from "./useNextReward";
import { WearButton } from "./WearButton";
import { WeekRow } from "./WeekRow";

/** What this device has already told this reader. */
type Told = {
  /** The last day the streak greeted them. */
  opened: string;
  /** The last day they heard that their reading counts. */
  day: string;
  rewards: string[];
};

/** Time for the last minute of reading to be saved. */
const pause = 1200;
/** A reward earned on another device is still news for this long. */
const newsDays = 7;

const nothing: Told = { opened: "", day: "", rewards: [] };
// For browsers that do not let us store anything.
const memory = new Map<string, Told>();

function readTold(key: string): Told {
  try {
    const kept = JSON.parse(localStorage.getItem(key) ?? "null");
    if (kept) return { ...nothing, ...kept };
  } catch {}
  return memory.get(key) ?? nothing;
}

function tell(key: string, told: Told) {
  memory.set(key, told);
  try {
    localStorage.setItem(key, JSON.stringify(told));
  } catch {}
}

/**
 * The streak, in the middle of the screen: when they first open the app on a
 * new day, and again when today's reading counts. A new reward takes its place.
 * It waits until they come out of the book, so it never interrupts the reading,
 * and stays out of Battle. The tour of the app goes first.
 */
export function StreakMoment({ user }: { user: string }) {
  const path = usePathname();
  const touring = useTouring();
  const quiet = touring || path.startsWith("/battle");
  const [streak, setStreak] = useState<Streak | null>(null);
  const [show, setShow] = useState<"streak" | "reward" | null>(null);

  useEffect(() => {
    const key = `bookedin:streak:${user}`;
    if (quiet) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;
    async function look() {
      const answer: Streak | null = await fetch("/api/streak", {
        cache: "no-store",
      })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null);
      if (gone || !answer) return;
      const told = readTold(key);
      const counts = answer.week.some(({ day }) => day === answer.day);
      const news = answer.earned.filter(
        ({ emblem, on }) =>
          !told.rewards.includes(emblem) && on > addDays(answer.day, -newsDays),
      );
      const isNew = counts
        ? told.day !== answer.day
        : told.opened !== answer.day;
      if (!isNew) return;
      tell(key, {
        opened: answer.day,
        day: counts ? answer.day : told.day,
        rewards: answer.earned.map(({ emblem }) => emblem),
      });
      setStreak(answer);
      setShow(news.length > 0 ? "reward" : "streak");
    }
    function wait() {
      clearTimeout(timer);
      if (document.hidden || readTold(key).day === today()) return;
      timer = setTimeout(look, pause);
    }
    wait();
    // On a phone the app often stays open overnight.
    document.addEventListener("visibilitychange", wait);
    return () => {
      gone = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
    };
  }, [path, quiet, user]);

  const close = () => setShow(null);
  return (
    <>
      <Today
        streak={streak}
        open={show === "streak" && !quiet}
        onClose={close}
      />
      <Reward
        streak={streak}
        open={show === "reward" && !quiet}
        onClose={close}
      />
    </>
  );
}

/** Their run, the week on its shelf, and the way back into the book. */
function Today({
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
  const days = (count: number) => formatUnit(count, "day", language);
  const run = streak?.run ?? 0;
  const counts = streak?.week.some(({ day }) => day === streak.day);
  const known = streak?.books.some(({ slug }) => slug === streak.last);
  return (
    <Sheet
      centred
      open={open}
      onClose={onClose}
      title={t.week}
      closeLabel={messages.reader.closeSheet}
    >
      {open && streak && (
        <div className="text-center">
          <EmblemArt
            emblem={streak.next?.emblem ?? "crown"}
            className="rise mx-auto w-16 text-accent"
          />
          <p className="mt-2 font-serif text-title font-medium text-balance text-accent">
            {run === 0 ? (
              t.streakAgain
            ) : run === 1 ? (
              t.streakBegun
            ) : (
              <Run text={fill(t.run, { days: days(run) })} />
            )}
          </p>
          <p className="mt-2 text-pretty">
            {counts
              ? t.todayCounts
              : run === 0
                ? t.streakAgainHint
                : fill(t.streakToday, { days: days(run + 1) })}
          </p>
          <div className="mt-6">
            <WeekRow
              days={streak.week}
              today={streak.day}
              books={streak.books}
            />
          </div>
          {next && <p className="mt-6 text-sm text-muted">{next}</p>}
          <Link
            href={
              counts
                ? "/profile?tab=reading"
                : known
                  ? `/read/${streak.last}`
                  : "/library"
            }
            onNavigate={onClose}
            className={`mt-4 w-full ${buttonStyle(counts ? "quiet" : "primary")}`}
          >
            {counts
              ? t.seeAll
              : known
                ? messages.book.continue
                : messages.book.start}
          </Link>
        </div>
      )}
    </Sheet>
  );
}

/** "12 days in a row", with the number large wherever the language puts it. */
function Run({ text }: { text: string }) {
  return text.split(/(\p{Nd}+)/u).map((part, index) =>
    index % 2 ? (
      <span key={index} className="text-[48px] leading-[56px]">
        {part}
      </span>
    ) : (
      part
    ),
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
      centred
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
