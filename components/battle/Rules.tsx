"use client";

import {
  BookOpen,
  Check,
  Flame,
  Lightbulb,
  Lock,
  MessagesSquare,
  Search,
  Star,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { marks, type Room } from "@/lib/battle/shared";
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

/** How a debate goes and what the AI gives points for. */
export function DebateRules() {
  const t = useI18n().messages.battle.debate;
  return (
    <RuleList
      rules={[
        [Timer, t.howLong],
        [Lightbulb, fill(t.rules.ideas, { most: marks.ideas })],
        [BookOpen, fill(t.rules.books, { most: marks.books })],
        [MessagesSquare, fill(t.rules.reply, { most: marks.reply })],
        [Lock, t.rules.voice],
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
