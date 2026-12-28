"use client";

import { Check, Eye, Hand, Sparkles, VenetianMask } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { storySeconds, storyTries, type Catch, type Room, type Story } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { usePeople } from "./Party";
import { CountUp, signedPoints } from "./Points";
import { chirp, play } from "./sound";
import { Answer, PickWay, useJudge, useTalk } from "./Talking";
import { TimeBar, useTimeLeft } from "./TimeBar";

type Spot = { turn: number; spot: number };

/** The story game while it is played: hide your word, and catch the others. */
export function Telling({
  room,
  story,
  offset,
  refresh,
}: {
  room: Room;
  story: Story;
  offset: number;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const { battle } = messages;
  const t = battle.story;
  const person = usePeople(room);
  const { code } = room;
  const { turn, turns, phase, changesAt, tries, twistAfter } = story;
  const left = useTimeLeft(changesAt, offset);
  const me = room.players.find((player) => player.me)?.id ?? "";
  const alone = room.players.length < 2;
  const mine = turns[turn - 1] === me;
  const by = person(turns[turn - 1]);
  const next = phase === "hear" && turn !== twistAfter ? person(turns[turn]) : null;
  const talking = phase === "turn" || phase === "settle";
  const mic = useTalk({
    code,
    game: "story",
    number: turn,
    phase: !mine ? null : phase === "turn" ? "talk" : phase === "settle" ? phase : null,
    done: false,
    changesAt,
    offset,
    left,
    refresh,
  });
  useJudge(code, story.ready, refresh, "story");

  const [picked, setPicked] = useState<Spot | null>(null);
  const [answer, setAnswer] = useState<Catch | null>(null);
  const [asking, setAsking] = useState(false);
  const talkingNow = mine && talking;
  const canCatch = !alone && tries > 0 && !talkingNow && phase !== "judge" && phase !== "ready";
  const word =
    picked &&
    story.parts
      .find((part) => part.turn === picked.turn)
      ?.text.split(" ")
      [picked.spot]?.replace(/^[\p{P}]+|[\p{P}]+$/gu, "");

  const accuse = async () => {
    setAsking(true);
    const result: Catch = await fetch(`/battle/${code}/catch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(picked),
    })
      .then((response) => (response.ok ? response.json() : "failed"))
      .catch(() => "failed");
    setAsking(false);
    setAnswer(result);
    if (result !== "failed") setPicked(null);
    if (result === "wrong") play("wrong");
    refresh();
  };

  // Every catch is news for the whole room.
  const caught = story.catches.filter((one) => one.right);
  const last = caught.at(-1);
  const count = caught.length;
  // How many of them everyone has seen. The rest is news.
  const [seen, setSeen] = useState(count);
  const news = count - seen;
  useEffect(() => {
    if (!news) return;
    play("best");
    const timer = setTimeout(() => setSeen(count), 4000);
    return () => clearTimeout(timer);
  }, [news, count]);
  useEffect(() => {
    if (phase === "twist") play("drum");
    else if (phase === "turn") chirp(null);
  }, [phase, turn]);

  if (phase === "reveal") return <Results room={room} story={story} />;

  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const catcher = person(last?.by);
  const victim = person(last && turns[last.turn - 1]);
  const waiting = phase === "settle" || (phase === "turn" && mic.finished);

  return (
    <>
      <div className="text-center">
        <p className="text-sm text-muted">{fill(t.part, { part: turn, parts: turns.length })}</p>
        <h1
          key={`${phase}${turn}`}
          aria-live="polite"
          className={`mt-4 font-serif text-title font-medium text-balance break-words ${css.stamp}`}
        >
          {phase === "ready"
            ? t.starts
            : phase === "twist"
              ? t.twist
              : phase === "guess"
                ? t.lastChance
                : phase === "judge"
                  ? t.judging
                  : phase === "hear"
                    ? next
                      ? next.me
                        ? t.youNext
                        : fill(t.next, { name: next.name })
                      : t.hold
                    : mine
                      ? t.yourTurn
                      : by && fill(t.theirTurn, { name: by.name })}
        </h1>
      </div>

      {story.word && phase !== "judge" && (
        <p
          key={story.word.en}
          className={`mx-auto mt-4 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-2 rounded-control border-2 border-dashed border-accent bg-surface px-4 py-2 ${css.deal}`}
        >
          <VenetianMask aria-hidden size={20} strokeWidth={1.5} className="shrink-0 text-accent" />
          {!story.used && <span className="text-sm text-muted">{t.yourWord}</span>}
          <strong className="font-serif text-section font-medium break-words">{story.word[language]}</strong>
          {story.used && (
            <span className={`inline-flex items-center gap-1 text-sm font-medium text-accent ${css.stamp}`}>
              <Check aria-hidden size={16} strokeWidth={2.5} />
              {t.used}
            </span>
          )}
        </p>
      )}

      <div role="status" className="relative z-10">
        {news > 0 && catcher && victim && (
          <p
            key={count}
            className={`absolute inset-x-0 top-8 mx-auto w-fit max-w-full rounded-sheet border-2 border-accent bg-surface px-4 py-2 text-center font-serif text-section font-medium text-balance break-words ${css.stamp}`}
          >
            <Scraps count={24} far={160} />
            {fill(catcher.me ? t.youCaught : victim.me ? t.caughtYou : t.caught, {
              catcher: catcher.name,
              name: victim.name,
            })}
          </p>
        )}
      </div>
      <Page
        room={room}
        small={talkingNow}
        story={story}
        picked={picked}
        onPick={
          canCatch
            ? (spot) => {
                setAnswer(null);
                setPicked(spot);
              }
            : undefined
        }
      />

      {phase === "ready" ? (
        <>
          {!alone && by && (
            <p className="mt-4 text-center font-medium text-balance break-words">
              {by.me ? t.youNext : fill(t.next, { name: by.name })}
            </p>
          )}
          <p className={`text-center text-balance text-muted ${alone ? "mt-4" : "mt-1"}`}>{alone ? t.howAlone : t.how}</p>
          <div className="mt-2 flex items-end justify-center gap-4">
            <EmoteArt kind="paper" live className="size-12 sm:size-20" />
            <p
              role="timer"
              aria-label={fill(battle.startsIn, { seconds })}
              className="min-w-16 text-center font-serif text-display font-medium text-accent tabular-nums"
            >
              <span key={seconds} className={`inline-block ${css.stamp}`}>
                {seconds}
              </span>
            </p>
            <EmoteArt kind="pencil" live className="size-12 sm:size-20" />
          </div>
          {!mic.way && <PickWay mic={mic} />}
        </>
      ) : phase === "judge" ? (
        <div className="mt-6 text-center">
          <EmoteArt kind="lamp" live className="size-24" />
        </div>
      ) : waiting ? (
        <p role="status" className="mt-4 text-center text-muted">
          {t.writing}
        </p>
      ) : phase === "turn" ? (
        <>
          <TimeBar left={left} seconds={storySeconds} />
          {mine && <Answer mic={mic} number={turn} left={left} label={t.goOn} />}
        </>
      ) : (
        phase === "guess" && <TimeBar left={left} seconds={15} done />
      )}

      {canCatch && story.parts.some((part) => part.by !== me && part.text) && (
        <div className="mt-4 text-center">
          {word ? (
            <Button type="button" onClick={accuse} disabled={asking} className="w-full gap-2">
              <Hand aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0 break-words">{fill(t.accuse, { word })}</span>
            </Button>
          ) : (
            <p className="text-sm text-balance text-muted">{t.tapWord}</p>
          )}
        </div>
      )}
      {!alone && !talkingNow && phase !== "ready" && phase !== "judge" && (
        <p className="mt-2 text-center text-sm text-muted">{fill(t.triesLeft, { left: tries, all: storyTries })}</p>
      )}
      <div role="status" className="min-h-6 text-center">
        {answer && answer !== "right" && (
          <p key={`${answer}${tries}`} className={`mt-2 font-medium ${css.shake}`}>
            {t.answers[answer]}
          </p>
        )}
      </div>
      <p role="alert" className="text-center text-sm text-danger">
        {mine && mic.problem && battle.debate[mic.problem]}
      </p>
    </>
  );
}

/** The story so far, like a page that is still being written. */
function Page({
  room,
  story,
  small,
  picked,
  onPick,
}: {
  room: Room;
  story: Story;
  /** Leaves room for the buttons and the keyboard. */
  small: boolean;
  picked: Spot | null;
  /** Missing while there is nothing to catch. */
  onPick?: (spot: Spot) => void;
}) {
  const page = useRef<HTMLDivElement>(null);
  const { parts, twist } = story;
  // The newest lines are at the bottom.
  useEffect(() => {
    page.current?.scrollTo({ top: page.current.scrollHeight });
  }, [parts.length, twist, small]);
  return (
    <div
      ref={page}
      className={`mt-4 overflow-y-auto overscroll-contain rounded-sheet border-2 border-ink bg-surface px-6 py-4 ${small ? "max-h-[24dvh] lg:max-h-[45dvh]" : "max-h-[38dvh] lg:max-h-[45dvh]"}`}
    >
      <Text room={room} story={story} picked={picked} onPick={onPick} />
    </div>
  );
}

function Text({
  room,
  story,
  picked = null,
  onPick,
}: {
  room: Room;
  story: Story;
  picked?: Spot | null;
  onPick?: (spot: Spot) => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle.story;
  const person = usePeople(room);
  const { parts, twist, twistAfter, turns } = story;
  const at = (list: Spot[], turn: number, spot: number) =>
    list.find((one) => one.turn === turn && one.spot === spot);

  const twistLine = twist && (
    <p key="twist" className={`my-3 border-y-2 border-accent py-3 text-center font-medium text-balance ${css.stamp}`}>
      <span className="sr-only">{t.twist} </span>
      {twist[language]}
    </p>
  );
  const line = ({ turn, by, text }: Story["parts"][number]) => {
    const speaker = person(by);
    // Nobody can be caught twice.
    const out = story.catches.some((one) => one.right && turns[one.turn - 1] === by);
    return (
      <div key={turn} className={`mt-3 flex gap-3 ${css.deal}`}>
        <Avatar seat={speaker?.seat ?? 0} small />
        <p className="min-w-0 flex-1 break-words">
          <span className="sr-only">{speaker?.name}: </span>
          {text.split(" ").map((word, spot) => {
            const tried = at(story.catches, turn, spot) as Story["catches"][number] | undefined;
            const lit = tried?.right || at(story.spots, turn, spot);
            const on = picked?.turn === turn && picked.spot === spot;
            return (
              <span key={spot}>
                {lit ? (
                  <mark className="rounded-[2px] bg-highlight px-1 font-medium text-ink">{word}</mark>
                ) : onPick && !out && !speaker?.me && !tried ? (
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => onPick({ turn, spot })}
                    className="inline cursor-pointer rounded-[2px] py-1 text-left break-words underline decoration-line decoration-dotted underline-offset-4 aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:no-underline"
                  >
                    {word}
                  </button>
                ) : tried ? (
                  <s className="text-muted">{word}</s>
                ) : (
                  word
                )}{" "}
              </span>
            );
          })}
        </p>
      </div>
    );
  };

  return (
    <div className="font-serif text-book">
      <p className="font-medium">{story.opening[language]}</p>
      {turns.map((_, i) => {
        const part = parts.find((one) => one.turn === i + 1 && one.text);
        return (
          <div key={i}>
            {part && line(part)}
            {i + 1 === twistAfter && twistLine}
          </div>
        );
      })}
    </div>
  );
}

/** The title and the review from the AI. */
function Review({ story, live = false }: { story: Story; live?: boolean }) {
  const { language, messages } = useI18n();
  const { title, review } = story;
  const words = review?.[language] ?? review?.en;
  return (
    <>
      <h1 className={`mt-1 text-center font-serif text-title font-medium text-balance break-words ${live ? css.stamp : ""}`}>
        {title?.[language] ?? title?.en ?? messages.battle.story.untitled}
      </h1>
      {words && (
        <div className="mt-4 flex items-end gap-2">
          <EmoteArt kind="lamp" live={live} className="size-16 shrink-0 sm:size-24" />
          <p className="min-w-0 flex-1 rounded-sheet rounded-bl-[2px] border-2 border-ink bg-surface px-4 py-3 break-words">
            <span className="block text-sm font-medium text-accent">{messages.battle.story.critic}</span>
            <span className="font-serif">{words}</span>
          </p>
        </div>
      )}
    </>
  );
}

/** Whose word was what, and who noticed. */
function Results({ room, story }: { room: Room; story: Story }) {
  const { language, messages } = useI18n();
  const t = messages.battle.story;
  const person = usePeople(room);
  const { results } = story;
  const alone = story.turns.every((id) => id === story.turns[0]);
  useEffect(() => play("right"), []);

  if (!story.parts.some((part) => part.text))
    return (
      <div className="mt-8 text-center">
        <EmoteArt kind="paper" live className="size-32" />
        <p role="status" className="mt-2 font-serif text-section font-medium text-balance">
          {t.empty}
        </p>
      </div>
    );

  return (
    <>
      <p className="text-center text-sm text-muted">{t.theEnd}</p>
      <Review story={story} live />
      <h2 className="mt-6 font-serif text-section font-medium">{alone ? t.yourWords : t.whoHid}</h2>
      <ul className="mt-2 grid gap-3">
        {results.map((one) => {
          const by = person(one.by);
          if (!by) return null;
          const catcher = person(one.caughtBy ?? undefined);
          return (
            <li key={one.by} className={`rounded-sheet border-2 border-line bg-surface px-4 py-3 ${css.deal}`}>
              <div className="flex items-center gap-3">
                <Avatar seat={by.seat} />
                <span className="min-w-0 flex-1 break-words">
                  <span className="block text-sm text-muted">{by.name}</span>
                  <strong className="font-serif font-medium">
                    {one.words.map((word) => word[language]).join(", ")}
                  </strong>
                </span>
                <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                  <CountUp to={one.total} signed />
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1">
                  <VenetianMask aria-hidden size={16} strokeWidth={1.5} />
                  {alone
                    ? fill(t.usedOf, { used: one.used, of: one.words.length })
                    : one.caughtBy
                      ? catcher
                        ? fill(catcher.me ? t.byYou : t.by, { name: catcher.name })
                        : t.wasCaught
                      : one.used
                        ? t.nobody
                        : t.never}{" "}
                  {one.sneak > 0 && signedPoints(one.sneak, language)}
                </span>
                {one.catches > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Eye aria-hidden size={16} strokeWidth={1.5} />
                    {t.catches} {signedPoints(one.catches, language)}
                  </span>
                )}
                {one.ai > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Sparkles aria-hidden size={16} strokeWidth={1.5} />
                    {messages.battle.party.ai} {signedPoints(one.ai, language)}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The finished story, to read again once the game is over. */
export function WholeStory({ room }: { room: Room }) {
  const t = useI18n().messages.battle.story;
  const { story } = room;
  if (!story?.parts.some((part) => part.text)) return null;
  return (
    <section className="mt-12">
      <p className="text-center text-sm text-muted">{t.whole}</p>
      <Review story={story} />
      <div className="mt-6 rounded-sheet border-2 border-ink bg-surface px-6 py-6">
        <Text room={room} story={story} />
      </div>
    </section>
  );
}
