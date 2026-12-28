import { BookOpen, ListChecks, Mic } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";

/**
 * How a relay goes round. `current` marks the step it is at, from 0. `quizMine`
 * is for the reader who takes the quiz.
 */
export async function RelaySteps({
  current,
  quizMine,
  solo,
}: {
  current?: number;
  quizMine?: boolean;
  /** Practising alone, so there is no friend. */
  solo?: boolean;
}) {
  const t = (await getMessages()).relay;
  const steps = [
    { Icon: Mic, text: t.stepExplain },
    { Icon: ListChecks, text: quizMine ? t.turnQuiz : solo ? t.stepQuizAlone : t.stepQuiz },
    { Icon: BookOpen, text: t.stepNext },
  ];
  return (
    <ol className="grid grid-cols-3">
      {steps.map(({ Icon, text }, index) => {
        const now = index === current;
        return (
          <li
            key={text}
            aria-current={now ? "step" : undefined}
            className="relative px-1 text-center"
          >
            {index > 0 && (
              <span
                aria-hidden
                className="absolute top-6 right-1/2 mr-8 h-px w-[calc(100%-64px)] bg-line"
              />
            )}
            <span
              className={`mx-auto grid size-12 place-items-center rounded-full border ${now ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-accent"}`}
            >
              <Icon aria-hidden size={20} strokeWidth={1.5} />
            </span>
            <span
              className={`mt-2 block text-sm text-pretty ${now ? "font-medium" : "text-muted"}`}
            >
              {text}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
