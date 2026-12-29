"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { answerQuiz } from "@/app/(app)/read/relay/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import { fill } from "@/lib/i18n/languages";
import { useTranslation } from "../useTranslation";
import { Player } from "../Player";
import type { Clip, Question, Result } from "./shared";

/** The listener's turn: hear the explanation, then three questions. */
export function Quiz({
  relayId,
  teacher,
  name,
  solo,
  clips,
  transcript,
  questions,
}: {
  relayId: string;
  teacher: string;
  name: string;
  /** Practising alone: the reader is also the teacher. */
  solo: boolean;
  clips: Clip[];
  transcript: string;
  questions: Question[];
}) {
  const { language, messages } = useI18n();
  const t = messages.relay;
  const router = useRouter();
  const translation = useTranslation();
  const [choices, setChoices] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, start] = useTransition();
  const answered = questions.every((_, i) => choices[i] !== undefined);

  const outcome =
    result &&
    {
      teach: t.passTeach,
      done: t.passDone,
      again: solo ? t.explainAgain : fill(t.theyAgain, { name }),
      listen: t.listenAgain,
    }[result.outcome];

  return (
    <>
      <section className="mt-6">
        <h2 className="font-serif text-section font-medium">
          {solo ? t.yourExplanation : fill(t.theirExplanation, { name })}
        </h2>
        {clips.map((clip) => (
          <Player
            key={clip.id}
            id={clip.id}
            writer={teacher}
            seconds={clip.seconds}
          />
        ))}
        <p className="mt-2 break-words whitespace-pre-line">{transcript}</p>
        {translation.done[transcript] ? (
          <p lang={language} className="mt-2 break-words text-muted">
            {translation.done[transcript]}
          </p>
        ) : (
          <button
            type="button"
            disabled={translation.busy}
            onClick={() => translation.translate([transcript], language)}
            className="min-h-11 cursor-pointer font-medium text-accent"
          >
            {translation.busy
              ? messages.marks.translating
              : messages.marks.translate}
          </button>
        )}
        <p role="status" className="text-danger">
          {translation.problem && messages.marks[translation.problem]}
        </p>
      </section>

      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          setProblem("");
          start(async () => {
            const next = await steady(
              answerQuiz,
              () => "answerFailed" as const,
            )(relayId, choices);
            if (typeof next === "string") setProblem(t[next]);
            else setResult(next);
          });
        }}
      >
        {questions.map((question, i) => (
          <fieldset key={question.question} className="mt-6">
            <legend className="font-medium">{question.question}</legend>
            {question.options.map((option, at) => (
              <label
                key={option}
                className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line px-4 py-2 has-checked:border-accent"
              >
                <input
                  type="radio"
                  name={`question-${i}`}
                  checked={choices[i] === at}
                  disabled={result !== null}
                  onChange={() =>
                    setChoices((now) => Object.assign([...now], { [i]: at }))
                  }
                  className="accent-accent"
                />
                <span className="min-w-0 break-words">{option}</span>
              </label>
            ))}
            {result && (
              <p
                className={`mt-1 text-sm ${result.wrong.includes(i) ? "text-danger" : "text-accent"}`}
              >
                {result.wrong.includes(i) ? t.wrong : t.right}
              </p>
            )}
          </fieldset>
        ))}
        {result ? (
          <div className="mt-6 text-center">
            <p role="status" className="font-medium">
              {fill(t.score, { score: result.score })} {outcome}
            </p>
            <Button
              type="button"
              className="mt-4 w-full"
              onClick={() => {
                setResult(null);
                setChoices([]);
                router.refresh();
              }}
            >
              {t.next}
            </Button>
          </div>
        ) : (
          <>
            <Button className="mt-6 w-full" disabled={busy || !answered}>
              {busy ? t.checking : t.check}
            </Button>
            <p role="status" className="mt-2 text-danger">
              {problem}
            </p>
          </>
        )}
      </form>
    </>
  );
}
