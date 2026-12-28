"use client";

import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Cover } from "@/components/library/Cover";
import { quizSeconds, type Quiz as State, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { Crowd } from "./Party";
import { CountUp } from "./Points";
import type { Shelved } from "./ReadNext";
import { QuizRules } from "./Rules";
import { play } from "./sound";
import { TimeBar, useTimeLeft } from "./TimeBar";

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
  const t = useI18n().messages.battle;
  const { phase, number, of, changesAt, question } = quiz;
  const left = useTimeLeft(changesAt, offset);
  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const book = library.find(({ slug }) => slug === room.reading?.book);

  if (phase === "ready" || !question)
    return (
      <div className="text-center">
        <p className="text-sm text-muted">{book?.title}</p>
        <h1 className="mt-1 font-serif text-title font-medium text-balance">{t.getReady}</h1>
        <div className="mt-6 flex items-end justify-center gap-4">
          {book && (
            <div className="w-28 -rotate-2">
              <Cover book={book} />
            </div>
          )}
          <p
            role="timer"
            aria-label={fill(t.startsIn, { seconds })}
            className="min-w-16 self-center font-serif text-display font-medium text-accent tabular-nums"
          >
            <span key={seconds} className={`inline-block ${css.stamp}`}>
              {seconds}
            </span>
          </p>
          <EmoteArt kind="clock" live className="size-20" />
        </div>
        <div className="text-left">
          <QuizRules alone={room.players.length < 2} />
        </div>
      </div>
    );

  return (
    <Question
      key={number}
      room={room}
      quiz={quiz}
      question={question}
      left={left}
      count={fill(t.quiz.question, { number, of })}
      refresh={refresh}
    />
  );
}

/** One question, its four answers, and then who picked what. */
function Question({
  room,
  quiz,
  question,
  left,
  count,
  refresh,
}: {
  room: Room;
  quiz: State;
  question: NonNullable<State["question"]>;
  left: number | null;
  count: string;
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
      <div className="text-center">
        <div aria-hidden className="mx-auto mb-4 flex max-w-40 gap-1">
          {Array.from({ length: of }, (_, index) => (
            <span
              key={index}
              className={`h-1 flex-1 rounded-full ${index < number ? "bg-accent" : "bg-line"}`}
            />
          ))}
        </div>
        <p className="text-sm text-muted">{count}</p>
        {question.kind === "line" ? (
          <>
            <h1 className="mt-1 font-serif text-title font-medium text-balance">{t.quiz.who}</h1>
            <blockquote
              className={`mt-2 rounded-sheet border-2 border-ink bg-surface px-4 py-4 lg:px-6 lg:py-6 font-serif text-section font-medium text-balance break-words ${css.deal}`}
            >
              “{question.text[language]}”
            </blockquote>
          </>
        ) : (
          <h1 className="rise mt-2 font-serif text-section font-medium text-balance break-words lg:text-title">
            {question.text[language]}
          </h1>
        )}
      </div>

      {shown ? (
        <div role="status" className="relative mt-4 text-center">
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
        <TimeBar left={left} seconds={quizSeconds} done={mine !== null} />
      )}

      <ul className="mt-4 grid gap-2 sm:grid-cols-2 sm:gap-3">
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
                className={`flex min-h-12 w-full items-center gap-3 rounded-sheet border-2 bg-surface px-4 py-2 text-left sm:min-h-16 transition-transform duration-(--fast) ease-glide enabled:cursor-pointer enabled:active:scale-98 ${on ? `border-accent ${css.hop}` : isWrong ? "border-danger" : "border-line"} ${(shown || mine !== null) && !on && !isWrong ? "opacity-60" : ""}`}
              >
                <span className="min-w-0 flex-1 font-medium break-words">{option[language]}</span>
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
        <p role="status" className="mt-4 text-center text-muted">
          {t.party.waiting}
        </p>
      )}
      {!shown && <Crowd room={room} ready={quiz.done} />}
      <p role="alert" className="mt-2 min-h-5 text-center text-sm text-danger">
        {failed && !shown && t.notSent}
      </p>
    </>
  );
}
