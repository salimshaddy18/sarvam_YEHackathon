"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { marks, playerName, type Mark, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { Avatar } from "./Avatar";
import { BestLine } from "./Debate";
import { EmoteArt } from "./Emote";
import css from "./fun.module.css";
import { CountUp } from "./Points";
import { play } from "./sound";

const parts = Object.keys(marks) as Mark[];

/** The scores of a debate, one at a time. Who won comes after this. */
export function Buildup({ room, onDone }: { room: Room; onDone: () => void }) {
  const { language, messages } = useI18n();
  const { battle, auth } = messages;
  const t = battle.debate;
  const { verdict, topic } = room.debate ?? {};
  const scored = room.players.flatMap((player, seat) => {
    const score = verdict?.[player.id];
    const name = player.me ? battle.you : playerName(player, auth.guestName);
    return score ? [{ id: player.id, seat, score, name }] : [];
  });
  const lines = scored.filter(({ score }) => score.best);
  const alone = scored.length < 2;

  // First every mark of every player, then their best lines, then a drum roll.
  const given = parts.length * scored.length;
  const drum = given + lines.length;
  const [step, setStep] = useState(0);
  // Longer lines take longer to read.
  const reading = lines[step - given]?.score.best?.length ?? 0;
  const newest = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const last = alone ? drum - 1 : drum;
    if (step > last) return onDone();
    if (step > 0) play(step < drum ? "tick" : "drum");
    // On a phone the last part is below the menu.
    if (step >= given)
      newest.current?.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    const wait = step < given ? 1000 : step < drum ? 1600 + 16 * reading : 1600;
    const timer = setTimeout(() => setStep(step + 1), wait);
    return () => clearTimeout(timer);
  }, [step, given, drum, alone, reading, onDone]);

  /** Whether a player's mark has been given. They take turns. */
  const shown = (part: number, index: number) => step > part * scored.length + index;

  return (
    <div className="text-center">
      <p className="text-sm text-muted">{t.scoring}</p>
      <h1 className="mt-2 font-serif text-section font-medium text-balance">
        {topic?.[language]}
      </h1>
      <ul className={`mt-6 grid gap-4 ${alone ? "mx-auto max-w-60" : "grid-cols-2"}`}>
        {scored.map(({ id, seat, score, name }, index) => (
          <li key={id} className="min-w-0">
            <span className="flex justify-center">
              <Avatar seat={seat} />
            </span>
            <p className="mt-2 truncate font-medium">{name}</p>
            <p className="font-serif text-display font-medium text-accent tabular-nums">
              <CountUp
                to={parts.reduce((sum, mark, part) => sum + (shown(part, index) ? score[mark] : 0), 0)}
              />
            </p>
            <dl className="mt-2 grid gap-2 text-left">
              {parts.map((mark, part) => (
                <div key={mark} className="flex min-h-8 items-center justify-between gap-2 border-t border-line pt-2">
                  <dt className="min-w-0 text-sm break-words text-muted">{t.marks[mark]}</dt>
                  <dd className="font-medium tabular-nums">
                    {shown(part, index) && (
                      <span className={`inline-block rounded-full bg-highlight px-3 text-ink ${css.stamp}`}>
                        {score[mark]}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div className="text-left">
        {lines.map(
          ({ id, name, score }, index) =>
            step > given + index - 1 &&
            step >= given && <BestLine key={id} name={name} text={score.best!} />,
        )}
      </div>
      {!alone && step >= drum && (
        <p role="status" className={`mt-6 font-serif text-title font-medium text-balance ${css.shake}`}>
          <EmoteArt kind="clock" live className="mr-2 size-16 align-middle" />
          {t.andWinner}
        </p>
      )}
      <div ref={newest} />
      <Button type="button" variant="quiet" onClick={onDone} className="mt-6">
        {battle.skip}
      </Button>
    </div>
  );
}
