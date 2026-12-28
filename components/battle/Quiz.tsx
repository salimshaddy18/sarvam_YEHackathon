"use client";

import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Cover } from "@/components/library/Cover";
import { quizSeconds, type Quiz as State, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill, inLanguage } from "@/lib/i18n/languages";
import stage from "./arena.module.css";
import { Avatar } from "./Avatar";
import { Scraps } from "./Emote";
import css from "./fun.module.css";
import { CountUp } from "./Points";
import type { Shelved } from "./ReadNext";
import { QuizRules } from "./Rules";
import { play } from "./sound";
import { Audience, panel, Stage } from "./Stage";
import { Clock, lastSeconds, useTimeLeft } from "./TimeBar";

/** The questions of Book with Friends. The last round after them is a Party. */
export function Quiz({
  room,
  quiz,
  library,
  offset,
  refresh,
}: {
  room: Room;
  quiz: State;
  library: Shelved[];
  offset: number;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const { phase, number, of, changesAt, question } = quiz;
  const left = useTimeLeft(changesAt, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const book = library.find(({ slug }) => slug === room.reading?.book);

  const waiting = phase === "ready" || !question;
  const mine = room.players.find((player) => player.me);
  const right = phase === "show" && (mine?.gained ?? 0) > 0;
  const tense = phase === "ask" && left !== null && left <= lastSeconds;

  return (
    <>
      <Stage
        room={room}
        number={number}
        of={of}
        place="show"
        label={waiting ? (book?.title ?? "") : fill(t.quiz.question, { number, of })}
        title={waiting ? t.getReady : question.kind === "line" ? t.quiz.who : inLanguage(question.text, language)}
        shut={waiting}
        done={phase === "ask" ? quiz.done : undefined}
        front={
          <Audience
            at={`${number}${phase}`}
            {...(right
              ? { mood: "clap", says: t.party.crowd.bravo }
              : tense
                ? { mood: "tense", says: t.keeper.hurry }
                : {})}
          />
        }
      >
        {waiting ? (
          <div className="mt-8 flex items-end justify-center gap-4">
            {book && (
              <div className="w-32 -rotate-2 lg:w-40">
                <Cover book={book} />
              </div>
            )}
            <p
              role="timer"
              aria-label={fill(t.startsIn, { seconds })}
              className={`min-w-24 self-center text-center font-serif text-display font-medium text-accent tabular-nums ${panel}`}
            >
              <span key={seconds} className={`inline-block ${css.stamp}`}>
                {seconds}
              </span>
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-[640px]">
            <Question key={number} room={room} quiz={quiz} question={question} left={left} refresh={refresh} />
          </div>
        )}
      </Stage>
      {waiting && (
        <div className="mx-auto max-w-[560px]">
          <QuizRules alone={room.players.length < 2} />
        </div>
      )}
    </>
  );
}

/** One question, its four answers, and then who picked what. */
function Question({
  room,
  quiz,
  question,
  left,
  refresh,
}: {
  room: Room;
  quiz: State;
  question: NonNullable<State["question"]>;
  left: number | null;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const { phase, number, of, answer, picks } = quiz;
  const [tapped, setTapped] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const mine = quiz.mine ?? tapped;
  const shown = phase === "show";
  const right = shown && mine === answer;
  const me = room.players.find((player) => player.me);
  const seconds = left === null ? "" : Math.ceil(left / 1000);

  useEffect(() => {
    if (shown) play(right ? "right" : "wrong");
  }, [shown, right]);

  const pick = async (choice: number) => {
    setTapped(choice);
    setFailed(false);
    play("tick");
    const ok = await fetch(`/battle/${room.code}/pick`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number, choice }),
    }).then(
      (response) => response.ok,
      () => false,
    );
    if (!ok) {
      setTapped(null);
      setFailed(true);
    }
    refresh();
  };

  return (
    <>
      {question.kind === "line" && (
        <div className={`mt-4 rounded-control bg-surface px-4 py-3 text-center lg:px-8 lg:py-4 ${stage.hung}`}>
          <p className="font-serif text-section font-medium text-balance break-words">“{inLanguage(question.text, language)}”</p>
        </div>
      )}

      {shown ? (
        <div role="status" className="relative mt-2 rounded-control border-2 border-ink bg-surface px-3 py-1 text-center">
          {right && <Scraps count={20} far={120} />}
          <p className="font-serif text-section font-medium text-accent">
            {right ? t.quiz.right : mine === null ? t.quiz.none : t.quiz.wrong}{" "}
            {right && <CountUp to={me?.gained ?? 0} signed />}
          </p>
          <p className="text-sm text-muted tabular-nums">
            {fill(number < of ? t.quiz.next : t.quiz.last, { seconds })}
          </p>
        </div>
      ) : (
        <Clock left={left} seconds={quizSeconds} done={mine !== null} />
      )}

      <ul className="mt-3 grid gap-2 sm:grid-cols-2 sm:gap-3">
        {question.options.map((option, index) => {
          const isRight = shown && index === answer;
          const isWrong = shown && index === mine && !isRight;
          const on = isRight || (!shown && index === mine);
          return (
            <li key={index} className="flex">
              <button
                type="button"
                aria-pressed={index === mine}
                disabled={mine !== null || shown || left === 0}
                onClick={() => pick(index)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-control border-3 bg-surface px-3 py-2 text-left sm:min-h-16 transition-transform duration-(--fast) ease-glide enabled:cursor-pointer enabled:active:scale-98 ${on ? `border-accent ${css.hop}` : isWrong ? "border-danger" : "border-ink"} ${(shown || mine !== null) && !on && !isWrong ? "text-muted" : ""}`}
              >
                <span
                  aria-hidden
                  className={`grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink font-serif font-medium ${on ? "bg-accent text-on-accent" : "bg-highlight text-ink"}`}
                >
                  {"ABCD"[index]}
                </span>
                <span className="min-w-0 flex-1 font-medium break-words">{inLanguage(option, language)}</span>
                {shown && (
                  <span aria-hidden className="flex shrink-0 -space-x-2">
                    {picks
                      .filter(({ choice }) => choice === index)
                      .map(({ by }) => {
                        const seat = room.players.findIndex(({ id }) => id === by);
                        return seat >= 0 && <Avatar key={by} seat={seat} small />;
                      })}
                  </span>
                )}
                {isRight ? (
                  <Check aria-label={t.correct} size={24} strokeWidth={2.5} className="shrink-0 text-accent" />
                ) : isWrong ? (
                  <X aria-label={t.notCorrect} size={24} strokeWidth={2.5} className="shrink-0 text-danger" />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      {!shown && mine !== null && room.players.length > 1 && (
        <p role="status" className="mx-auto mt-2 w-fit rounded-control bg-surface px-3 py-1 text-center text-muted">
          {t.party.waiting}
        </p>
      )}
      {failed && !shown && (
        <p role="alert" className="mx-auto mt-2 w-fit rounded-control bg-surface px-3 py-1 text-sm text-danger">
          {t.notSent}
        </p>
      )}
    </>
  );
}
