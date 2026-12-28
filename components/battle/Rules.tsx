"use client";

import {
  BookOpen,
  Check,
  Eye,
  Flame,
  Lightbulb,
  Lock,
  Mic,
  Quote,
  Search,
  Sparkles,
  Star,
  Timer,
  Users,
  VenetianMask,
  type LucideIcon,
} from "lucide-react";
import { guessSeconds, partyMarks, partySeconds, quizMarks, quizSeconds, storyMarks, storySeconds, storyTries, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

/** How to earn more in Book Hunt, in a few short lines. */
export function Rules({ typing, voice }: Pick<Room, "typing" | "voice">) {
  const t = useI18n().messages.battle;
  const hint = fill(t.pickHint, { right: 10, wrong: 5 });
  return (
    <RuleList
      rules={[
        [Search, typing ? t.rules.one : hint],
        [Timer, typing ? t.rules.speed : t.rules.quick],
        ...(typing ? [] : [[Check, t.rules.perfect] as Rule]),
        [Flame, t.rules.streak],
        [Star, t.rules.last],
        ...(voice ? [[Lock, t.debate.rules.voice] as Rule] : []),
      ]}
    />
  );
}

/** How a round goes and where the points come from. */
export function PartyRules() {
  const { party: t, debate } = useI18n().messages.battle;
  return (
    <RuleList
      rules={[
        [Timer, fill(t.rules.rounds, { seconds: partySeconds })],
        [Users, fill(t.rules.vote, { points: partyMarks.vote })],
        [Sparkles, fill(t.rules.ai, { points: partyMarks.ai })],
        [Star, t.rules.last],
        [Lock, debate.rules.voice],
      ]}
    />
  );
}

/** What the quiz asks, and where the points come from. */
export function QuizRules({ alone = false }: { alone?: boolean }) {
  const { quiz: t, party, debate } = useI18n().messages.battle;
  return (
    <RuleList
      rules={[
        [BookOpen, fill(t.rules.ask, { seconds: quizSeconds })],
        [Timer, fill(t.rules.fast, quizMarks)],
        [Quote, t.rules.line],
        [Sparkles, fill(t.rules.final, { seconds: partySeconds })],
        ...(alone ? [] : [[Users, fill(party.rules.vote, { points: partyMarks.vote * 2 })] as Rule]),
        [Lock, debate.rules.voice],
      ]}
    />
  );
}

/** The whole game in three steps. */
export function StorySteps() {
  const t = useI18n().messages.battle.story;
  return (
    <ol className="grid gap-2 text-left max-sm:text-sm sm:gap-3">
      {(
        [
          [Mic, fill(t.rules.turn, { seconds: storySeconds })],
          [VenetianMask, fill(t.rules.hide, { points: storyMarks.hidden })],
          [Eye, fill(t.rules.spot, { points: storyMarks.caught, tries: storyTries })],
        ] as Rule[]
      ).map(([Icon, text]) => (
        <li key={text} className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
            <Icon aria-hidden size={20} strokeWidth={1.5} />
          </span>
          <span className="min-w-0">{text}</span>
        </li>
      ))}
    </ol>
  );
}

/** How to hide a word, and how to catch one. */
export function StoryRules() {
  const { story: t, debate } = useI18n().messages.battle;
  return (
    <RuleList
      rules={[
        [Mic, fill(t.rules.turn, { seconds: storySeconds })],
        [VenetianMask, fill(t.rules.hide, { points: storyMarks.hidden })],
        [Eye, fill(t.rules.spot, { points: storyMarks.caught, tries: storyTries })],
        [Sparkles, fill(t.rules.ai, { points: storyMarks.ai })],
        [Lock, debate.rules.voice],
      ]}
    />
  );
}

/** How clues and points work in Guess the Book. */
export function GuessRules() {
  const t = useI18n().messages.battle;
  return (
    <RuleList
      rules={[
        [Lightbulb, t.guess.rules.clue],
        [Search, t.guess.rules.search],
        [Timer, fill(t.guess.rules.time, { seconds: guessSeconds })],
        [Star, t.rules.last],
      ]}
    />
  );
}

type Rule = [LucideIcon, string];

function RuleList({ rules }: { rules: Rule[] }) {
  const t = useI18n().messages.battle;
  return (
    <section className="mt-8">
      <h2 className="text-sm font-medium">{t.howToScore}</h2>
      <ul className="mt-2 grid gap-2">
        {rules.map(([Icon, text]) => (
          <li key={text} className="flex items-start gap-3">
            <Icon
              aria-hidden
              size={20}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-accent"
            />
            <span className="min-w-0">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
