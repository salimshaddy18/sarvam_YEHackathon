"use client";

import { Check, Eye, Hand, Sparkles, VenetianMask } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { storySeconds, storyTries, type Catch, type Room, type Story } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill, inLanguage } from "@/lib/i18n/languages";
import stage from "./arena.module.css";
import { Avatar } from "./Avatar";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { usePeople } from "./Party";
import { CountUp, signedPoints } from "./Points";
import { chirp, play } from "./sound";
import { Audience, panel, Play, Stage } from "./Stage";
import { Answer, PickWay, useJudge, useTalk } from "./Talking";
import { Clock, lastSeconds, useTimeLeft } from "./TimeBar";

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

  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const catcher = person(last?.by);
  const victim = person(last && turns[last.turn - 1]);
  const waiting = phase === "settle" || (phase === "turn" && mic.finished);

  const shut = phase === "ready" || phase === "judge";
  const title =
    phase === "ready"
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
                : by
                  ? fill(t.theirTurn, { name: by.name })
                  : t.hold;

  if (phase === "reveal")
    return (
      <Stage
        room={room}
        number={turn}
        of={turns.length}
        place="night"
        label={t.theEnd}
        title={story.title?.[language] ?? story.title?.en ?? t.untitled}
        front={<Audience mood="clap" says={battle.party.crowd.bravo} at="end" />}
      >
        <div className="mx-auto max-w-[640px]">
          <Results room={room} story={story} />
        </div>
      </Stage>
    );

  const page = (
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
  );
  const secret = story.word && phase !== "judge" && (
    <p
      key={story.word.en}
      className={`mx-auto mt-4 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-2 rounded-control bg-surface px-4 py-1 lg:py-2 ${stage.hung}`}
    >
      <VenetianMask aria-hidden size={20} strokeWidth={1.5} className="shrink-0 text-accent" />
      {!story.used && <span className="text-sm text-muted">{t.yourWord}</span>}
      <strong className="font-serif text-section font-medium break-words">{inLanguage(story.word, language)}</strong>
      {story.used && (
        <span className={`inline-flex items-center gap-1 text-sm font-medium text-accent ${css.stamp}`}>
          <Check aria-hidden size={16} strokeWidth={2.5} />
          {t.used}
        </span>
      )}
    </p>
  );

  return (
    <Stage
      room={room}
      number={turn}
      of={turns.length}
      place="night"
      label={fill(t.part, { part: turn, parts: turns.length })}
      title={title}
      shut={shut}
    >
      {secret}
      {phase === "ready" ? (
        <div className="mx-auto max-w-[640px]">
          {page}
          <div className={`mt-6 text-center ${panel}`}>
            {!alone && by && (
              <p className="font-medium text-balance break-words">
                {by.me ? t.youNext : fill(t.next, { name: by.name })}
              </p>
            )}
            <p className="text-balance text-muted">{alone ? t.howAlone : t.how}</p>
            <p
              role="timer"
              aria-label={fill(battle.startsIn, { seconds })}
              className="font-serif text-display font-medium text-accent tabular-nums"
            >
              <span key={seconds} className={`inline-block ${css.stamp}`}>
                {seconds}
              </span>
            </p>
            {!mic.way && (
              <div className="*:mt-2">
                <PickWay mic={mic} />
              </div>
            )}
          </div>
        </div>
      ) : phase === "judge" ? (
        <div className="mt-6 text-center">
          <EmoteArt kind="lamp" live className="size-32 lg:size-48" />
        </div>
      ) : (
        <Play
          {...(news > 0
            ? { kind: "trophy", mood: "glad", says: battle.keeper.good }
            : phase === "twist"
              ? { kind: "eraser", mood: "tense", says: t.says.twist }
              : phase === "turn" && !waiting && left !== null && left <= lastSeconds
                ? { kind: "clock", mood: "tense", says: battle.keeper.hurry }
                : talkingNow
                  ? { kind: "pencil", says: t.goOn }
                  : canCatch && phase !== "turn" && phase !== "settle"
                    ? { kind: "mug", says: t.says.odd }
                    : { kind: "lamp", says: t.says.listen })}
        >
          {phase === "turn" && !waiting && <Clock left={left} seconds={storySeconds} />}
          {phase === "guess" && <Clock left={left} seconds={15} done />}
          <div className="relative">
            <div role="status" className="absolute inset-x-0 top-8 z-10">
              {news > 0 && catcher && victim && (
                <p
                  key={count}
                  className={`relative mx-auto w-fit max-w-full rounded-sheet border-3 border-accent bg-surface px-4 py-2 text-center font-serif text-section font-medium text-balance break-words ${css.stamp}`}
                >
                  <Scraps count={24} far={160} />
                  {fill(catcher.me ? t.youCaught : victim.me ? t.caughtYou : t.caught, {
                    catcher: catcher.name,
                    name: victim.name,
                  })}
                </p>
              )}
            </div>
            {page}
          </div>
          {talkingNow && !waiting && (
            <div className={`mt-4 *:first:mt-0 ${panel}`}>
              <Answer mic={mic} number={turn} left={left} label={t.goOn} />
            </div>
          )}
          {waiting && (
            <p role="status" className="mx-auto mt-4 w-fit rounded-control bg-surface px-3 py-1 text-center text-muted">
              {t.writing}
            </p>
          )}
          {!alone && !talkingNow && (
            <div className={`mt-4 text-center ${panel}`}>
              {canCatch &&
                story.parts.some((part) => part.by !== me && part.text) &&
                (word ? (
                  <Button type="button" onClick={accuse} disabled={asking} className="w-full gap-2">
                    <Hand aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
                    <span className="min-w-0 break-words">{fill(t.accuse, { word })}</span>
                  </Button>
                ) : (
                  <p className="font-medium text-balance">{t.tapWord}</p>
                ))}
              <p className="mt-1 text-sm text-muted">{fill(t.triesLeft, { left: tries, all: storyTries })}</p>
              <div role="status">
                {answer && answer !== "right" && (
                  <p key={`${answer}${tries}`} className={`mt-1 font-medium ${css.shake}`}>
                    {t.answers[answer]}
                  </p>
                )}
              </div>
            </div>
          )}
        </Play>
      )}
      {mine && mic.problem && (
        <p role="alert" className="mx-auto mt-2 w-fit rounded-control bg-surface px-3 py-1 text-center text-sm text-danger">
          {battle.debate[mic.problem]}
        </p>
      )}
    </Stage>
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
    <div className={`mx-[10px] mt-5 ${stage.tome}`}>
      <div
        ref={page}
        className={`overflow-y-auto overscroll-contain px-4 py-3 lg:px-8 lg:py-4 ${small ? "max-h-[16dvh] lg:max-h-[28dvh]" : "max-h-[34dvh] lg:max-h-[40dvh]"}`}
      >
        <Text room={room} story={story} picked={picked} onPick={onPick} />
      </div>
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
      {inLanguage(twist, language)}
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
      <p className="font-medium">{inLanguage(story.opening, language)}</p>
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

/** What the AI thought of it. */
function Review({ story, live = false }: { story: Story; live?: boolean }) {
  const { language, messages } = useI18n();
  const words = story.review?.[language] ?? story.review?.en;
  if (!words) return null;
  return (
    <div className="mt-4 flex items-end gap-2">
      <EmoteArt kind="lamp" live={live} className={`shrink-0 ${live ? "size-20 lg:size-32" : "size-16 sm:size-24"}`} />
      <p className={`min-w-0 flex-1 rounded-sheet rounded-bl-[2px] border-2 border-ink bg-surface px-4 py-3 break-words ${live ? css.stamp : ""}`}>
        <span className="block text-sm font-medium text-accent">{messages.battle.story.critic}</span>
        <span className="font-serif">{words}</span>
      </p>
    </div>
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
      <div className="mt-6 text-center">
        <EmoteArt kind="paper" live className="size-32 lg:size-48" />
        <p role="status" className={`mx-auto mt-2 w-fit font-serif text-section font-medium text-balance ${panel}`}>
          {t.empty}
        </p>
      </div>
    );

  return (
    <>
      <Review story={story} live />
      <h2 className="mx-auto mt-4 w-fit rounded-control bg-surface px-3 font-serif text-section font-medium">
        {alone ? t.yourWords : t.whoHid}
      </h2>
      <ul className={`mt-2 grid gap-2 ${results.length > 3 ? "lg:grid-cols-2" : ""}`}>
        {results.map((one) => {
          const by = person(one.by);
          if (!by) return null;
          const catcher = person(one.caughtBy ?? undefined);
          return (
            <li key={one.by} className={`rounded-control border-3 border-ink bg-surface px-3 py-2 ${css.deal}`}>
              <div className="flex items-center gap-3">
                <Avatar seat={by.seat} />
                <span className="min-w-0 flex-1 break-words">
                  <span className="block text-sm text-muted">{by.name}</span>
                  <strong className="font-serif font-medium">
                    {one.words.map((word) => inLanguage(word, language)).join(", ")}
                  </strong>
                </span>
                <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                  <CountUp to={one.total} signed />
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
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
  const { language, messages } = useI18n();
  const t = messages.battle.story;
  const { story } = room;
  if (!story?.parts.some((part) => part.text)) return null;
  return (
    <section className="mt-12">
      <p className="text-center text-sm text-muted">{t.whole}</p>
      <h1 className="mt-1 text-center font-serif text-title font-medium text-balance break-words">
        {story.title?.[language] ?? story.title?.en ?? t.untitled}
      </h1>
      <Review story={story} />
      <div className="mt-6 rounded-sheet border-2 border-ink bg-surface px-6 py-6">
        <Text room={room} story={story} />
      </div>
    </section>
  );
}
