"use client";

import { useActionState, useEffect } from "react";
import { start, startTelling, startReading, startTopic, startGuessing } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { answerWays, roundSeconds, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import { fill } from "@/lib/i18n/languages";

const failed = () => ({ error: "failed" as const });
const startSteadily = steady(start, failed);

const option =
  "flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface has-checked:border-accent";

/** The host picks how to answer and for how long, then starts the game. */
export function StartForm({
  room,
  onStart,
  quiet = false,
}: {
  room: Room;
  onStart: () => void;
  /** For when something else is the main button. */
  quiet?: boolean;
}) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(startSteadily, {});

  // Show the first round without waiting for the next look at the room.
  useEffect(() => {
    onStart();
  }, [state, onStart]);

  return (
    <form action={action} className="mt-4 lg:mt-8">
      <input type="hidden" name="code" value={room.code} />
      {/* First, so on a phone nobody has to scroll to play. */}
      <Button disabled={pending} variant={quiet ? "quiet" : "primary"} className="w-full">
        {room.status === "finished" ? t.playAgain : t.start}
      </Button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
      <fieldset className="mt-6">
        <legend className="text-sm font-medium">{t.answerBy}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {answerWays.map((way) => (
            <label key={way} className={`${option} px-4 py-2 sm:flex-col sm:items-start sm:px-3`}>
              <input
                type="radio"
                name="answer"
                value={way}
                defaultChecked={way === (room.voice ? "say" : room.typing ? "type" : "pick")}
                className="size-4 shrink-0 accent-accent"
              />
              <span className="min-w-0 text-left">
                <span className="block">{t[way]}</span>
                <span className="block text-sm text-muted">
                  {t.answerAbout[way]}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="text-sm font-medium">{t.timePerRound}</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {roundSeconds.map((seconds) => (
            <label
              key={seconds}
              className={`${option} justify-center px-2 text-center`}
            >
              <input
                type="radio"
                name="seconds"
                value={seconds}
                defaultChecked={seconds === room.seconds}
                className="size-4 shrink-0 accent-accent"
              />
              {fill(t.seconds, { seconds })}
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  );
}

const starts = {
  topic: steady(startTopic, failed),
  story: steady(startTelling, failed),
  guess: steady(startGuessing, failed),
  book: steady(startReading, failed),
};

/** Nothing to choose here: we pick the prompts and the books. */
export function StartNow({
  room,
  onStart,
  quiet = false,
}: {
  room: Room;
  onStart: () => void;
  /** For when something else is the main button. */
  quiet?: boolean;
}) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(
    starts[room.game === "scribble" ? "topic" : room.game],
    {},
  );
  useEffect(() => {
    onStart();
  }, [state, onStart]);

  return (
    <form action={action} className="mt-4 lg:mt-8">
      <input type="hidden" name="code" value={room.code} />
      <Button disabled={pending} variant={quiet ? "quiet" : "primary"} className="w-full">
        {room.status === "finished" ? t.playAgain : room.game === "book" ? t.reading.start : t.start}
      </Button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
    </form>
  );
}
