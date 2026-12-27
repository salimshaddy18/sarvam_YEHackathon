"use client";

import { Fragment } from "react";
import { marks, playerName, type Mark, type Room, type Score } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { BestLine, Quote } from "./Debate";
import { Points } from "./Points";

/** Why each player got their points, with the words they were given for. */
export function Verdicts({ room }: { room: Room }) {
  const { language, messages } = useI18n();
  const { battle, auth } = messages;
  const t = battle.debate;
  const { verdict, words = [], topic, rival } = room.debate ?? {};
  if (!verdict || !topic) return null;
  const scored = room.players.flatMap((player, seat) => {
    const score: Score | undefined = verdict[player.id];
    return score ? [{ player, seat, score }] : [];
  });

  return (
    <section className="mt-12">
      <p className="text-sm text-muted">{t.question}</p>
      <h2 className="font-serif text-section font-medium text-balance">
        {topic[language]}
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {scored.map(({ player, seat, score }) => (
          <li key={player.id} className="py-6">
            <div className="flex items-center gap-3">
              <Avatar seat={seat} />
              <span className="min-w-0 flex-1 font-medium break-words">
                {player.me ? battle.you : playerName(player, auth.guestName)}
              </span>
              <span className="shrink-0 font-medium">
                <Points value={score.total} />
              </span>
            </div>
            <p className="mt-3 text-balance">
              {score.reason ? score.reason[language] : t.silent}
            </p>
            {score.best && <BestLine text={score.best} />}
            <dl className="mt-4 grid gap-2 text-sm">
              {(Object.keys(marks) as Mark[]).map((mark) => (
                <div key={mark} className="flex items-center gap-3">
                  <dt className="w-24 shrink-0 break-words">{t.marks[mark]}</dt>
                  <div aria-hidden className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full origin-left bg-accent"
                      style={{ transform: `scaleX(${score[mark] / marks[mark]})` }}
                    />
                  </div>
                  <dd className="shrink-0 text-muted tabular-nums">
                    {fill(battle.progress, { have: score[mark], need: marks[mark] })}
                  </dd>
                </div>
              ))}
            </dl>
            {score.reason && (
              <details className="mt-2">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-accent">
                  {t.whatWasSaid}
                </summary>
                {([1, 2] as const).map((turn) => (
                  <Fragment key={turn}>
                    {turn === 2 && rival && <Quote name={t.rival} text={rival} />}
                    <Quote
                      name={turn === 1 ? t.theTalk : t.marks.reply}
                      text={words.find((w) => w.by === player.id && w.turn === turn)?.text ?? ""}
                    />
                  </Fragment>
                ))}
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
