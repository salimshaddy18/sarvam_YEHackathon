"use client";

import { ArrowRight, BookOpen, Check, Download, Ear, Eye, Hand, Mic, Sparkles, VenetianMask } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { playerName, storySeconds, storyTries, type Catch, type Room, type Story } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill, inLanguage } from "@/lib/i18n/languages";
import stage from "./arena.module.css";
import { Avatar } from "./Avatar";
import daylight from "./daylight.module.css";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { usePeople } from "./Party";
import { PictureSheet } from "./PictureSheet";
import { CountUp, signedPoints } from "./Points";
import { StorySteps } from "./Rules";
import { chirp, play } from "./sound";
import { drawStory, plain } from "./storyPicture";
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

  // Whoever has picked how to talk is ready to begin.
  const { way, sayDone } = mic;
  const amReady = story.readies.includes(me);
  useEffect(() => {
    if (phase === "ready" && way && !amReady) void sayDone();
  }, [phase, way, amReady, sayDone]);

  const [picked, setPicked] = useState<Spot | null>(null);
  const [answer, setAnswer] = useState<Catch | null>(null);
  const [asking, setAsking] = useState(false);
  const talkingNow = mine && talking;
  const canCatch = !alone && tries > 0 && !talkingNow && phase !== "judge" && phase !== "ready" && phase !== "next";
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
    // Your own turn sounds different.
    else if (phase === "turn" && mine) play("right");
    else if (phase === "turn") chirp(null);
  }, [phase, turn, mine]);

  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const catcher = person(last?.by);
  const victim = person(last && turns[last.turn - 1]);
  const waiting = phase === "settle" || (phase === "turn" && mic.finished);

  const shut = phase === "ready" || phase === "next" || phase === "judge";
  const title =
    phase === "ready"
      ? t.howToPlay
      : phase === "next"
        ? by?.me
          ? t.youStart
          : fill(t.nameStarts, { name: by?.name ?? "" })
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

  // What this player has to do right now, in one line.
  const over = phase === "hear" || phase === "twist";
  const coming = turns.findIndex((id, i) => id === me && i >= turn);
  const before = person(turns[coming - 1]);
  const now = talkingNow
    ? mic.way === "type" ? t.howType : t.how
    : phase === "guess" || (!over && !talking)
      ? null
      : coming < 0
        ? t.listenOnly
        : coming === turn
          ? over
            ? t.getReady
            : t.listenNext
          : fill(t.listenLater, { name: before?.name ?? "" });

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
        <Results room={room} story={story} />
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
  const secret = story.word && !shut && (
    <p
      key={story.word.en}
      className={`mx-auto mt-4 flex w-fit max-w-full lg:mx-0 flex-wrap items-center justify-center gap-x-2 rounded-control bg-surface px-4 py-1 lg:py-2 ${stage.hung}`}
    >
      <VenetianMask aria-hidden size={20} strokeWidth={1.5} className="shrink-0 text-accent" />
      {!story.used && <span className="text-sm text-muted">{talkingNow ? t.yourWord : t.nextWord}</span>}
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
      label={
        phase === "ready" || phase === "next"
          ? battle.games.story.name
          : fill(t.part, { part: turn, parts: turns.length })
      }
      title={title}
      shut={shut}
      busy={talkingNow}
    >
      <div className="lg:flex lg:items-stretch lg:justify-center lg:gap-4">
      {phase !== "judge" && now && (
        <p
          key={now}
          className={`mx-auto mt-4 flex w-fit max-w-full lg:mx-0 items-center gap-2 rounded-control border-3 border-ink px-3 py-1 text-balance lg:py-2 ${talkingNow ? "bg-accent font-medium text-on-accent" : "bg-surface"} ${css.stamp}`}
        >
          {talkingNow || now === t.getReady ? (
            <Mic aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
          ) : (
            <Ear aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
          )}
          {now}
        </p>
      )}
      {secret}
      </div>
      {phase === "ready" ? (
        <div className={`mx-auto mt-3 max-w-[640px] lg:mt-6 ${panel}`}>
          {alone ? <p>{t.howAlone}</p> : <StorySteps />}
          {mic.way || amReady ? (
            <div role="status" className={`mt-6 text-center ${css.stamp}`}>
              <p className="font-serif text-section font-medium text-accent">{t.youReady}</p>
              {!alone && <p className="text-muted">{battle.party.waiting}</p>}
            </div>
          ) : (
            <div className="mt-3 text-center *:last:mt-2 lg:mt-6">
              <p className="font-serif text-section max-sm:text-base font-medium text-balance">{t.choose}</p>
              <PickWay mic={mic} />
            </div>
          )}
          {!alone && (
            <ul className="mt-4 flex flex-wrap justify-center gap-4 lg:mt-6">
              {room.players.map((player, seat) => (
                <li key={player.id} className="flex w-16 flex-col items-center text-center text-sm">
                  <span className={`relative ${story.readies.includes(player.id) ? "" : "opacity-60"}`}>
                    <Avatar seat={seat} />
                    {story.readies.includes(player.id) && (
                      <Check
                        role="img"
                        aria-label={t.ready}
                        size={20}
                        strokeWidth={2.5}
                        className={`absolute -right-2 -bottom-1 rounded-full border-2 border-ink bg-surface text-accent ${css.stamp}`}
                      />
                    )}
                  </span>
                  <span className="mt-1 max-w-full truncate">{person(player.id)?.name}</span>
                </li>
              ))}
            </ul>
          )}
          <p role="timer" className="mt-4 text-center text-sm text-muted tabular-nums">
            {fill(battle.startsIn, { seconds })}
          </p>
        </div>
      ) : phase === "next" ? (
        <div className="mx-auto max-w-[640px]">
        {/* The first line, so that nobody has to read it while the time runs. */}
        {page}
        <div className={`mt-6 text-center ${panel}`}>
          {!alone && (
            <ol aria-label={t.order} className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3">
              {turns.slice(0, room.players.length).map((id, i) => {
                const player = person(id);
                return (
                  <Fragment key={id}>
                    {i > 0 && <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="text-muted" />}
                    <li className={`flex w-20 flex-col items-center gap-1 ${i ? "" : "font-medium"}`}>
                      <Avatar seat={player?.seat ?? 0} big={i === 0} />
                      <span className="max-w-full truncate">{player?.name}</span>
                    </li>
                  </Fragment>
                );
              })}
            </ol>
          )}
          <p className="mt-4 font-medium text-balance">{by?.me ? t.getReady : coming === 1 ? t.listenNext : fill(t.listenLater, { name: before?.name ?? "" })}</p>
          {by?.me && story.word && (
            <p className="mt-2">
              <span className="text-sm text-muted">{t.yourWord}: </span>
              <strong className="font-serif text-section font-medium">{inLanguage(story.word, language)}</strong>
            </p>
          )}
          <p role="timer" aria-label={fill(battle.startsIn, { seconds })} className="font-serif text-display font-medium text-accent tabular-nums">
            <span key={seconds} className={`inline-block ${css.stamp}`}>{seconds}</span>
          </p>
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
          {phase === "guess" && <Clock left={left} seconds={20} done />}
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
  const { messages } = useI18n();
  const t = messages.battle.story;
  const page = useRef<HTMLDivElement>(null);
  const { parts, twist } = story;
  // The whole story closes by itself when it is your turn.
  const [open, setOpen] = useState<boolean | null>(null);
  // The newest lines are at the bottom.
  useEffect(() => {
    page.current?.scrollTo({ top: page.current.scrollHeight });
  }, [parts.length, twist, small]);
  return (
    <div className={`mx-[10px] mt-5 ${stage.tome}`}>
      <div
        ref={page}
        className={`overflow-y-auto overscroll-contain px-4 py-3 lg:px-8 lg:py-4 ${small ? "max-h-[16dvh] lg:max-h-[28dvh]" : "max-h-[34dvh] lg:max-h-[30dvh]"}`}
      >
        <Text room={room} story={story} picked={picked} onPick={onPick} />
      </div>
      {parts.some((part) => part.text) && (
        <button
          type="button"
          onClick={() => setOpen(small)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border-t-2 border-line px-4 text-sm font-medium text-accent"
        >
          <BookOpen aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
          {t.readAll}
        </button>
      )}
      <Sheet open={open === small} onClose={() => setOpen(null)} title={t.whole} closeLabel={messages.reader.closeSheet}>
        <Text
          room={room}
          story={story}
          picked={picked}
          onPick={
            onPick &&
            ((spot) => {
              onPick(spot);
              setOpen(null);
            })
          }
        />
      </Sheet>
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
    // There is one secret word in each part.
    const out = story.catches.some((one) => one.right && one.turn === turn);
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
                    className="inline cursor-pointer rounded-[2px] py-1 text-left break-words underline decoration-muted decoration-dotted underline-offset-4 aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:no-underline"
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
    <div className="mx-auto max-w-[640px] lg:grid lg:max-w-none lg:grid-cols-2 lg:items-start lg:gap-6">
      <div>
        <Review story={story} live />
        <h2 className="mx-auto mt-4 w-fit rounded-control bg-surface px-3 font-serif text-section font-medium">
          {alone ? t.yourWords : t.whoHid}
        </h2>
        <ul className="mt-2 grid gap-2">
          {results.map((one) => {
            const by = person(one.by);
            if (!by) return null;
            return (
              <li key={one.by} className={`rounded-control border-3 border-ink bg-surface px-3 py-2 ${css.deal}`}>
                <div className="flex items-center gap-3">
                  <Avatar seat={by.seat} />
                  <span className="min-w-0 flex-1 font-medium break-words">{by.name}</span>
                  <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                    <CountUp to={one.total} signed />
                  </span>
                </div>
                <ul className="mt-1 grid gap-1">
                  {one.words.map((word, i) => {
                    const catcher = person(word.caughtBy ?? undefined);
                    return (
                      <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <strong className="min-w-0 font-serif font-medium break-words">{inLanguage(word, language)}</strong>
                        <span className={`text-sm ${word.used && !word.caughtBy ? "font-medium text-accent" : "text-muted"}`}>
                          {word.caughtBy
                            ? catcher
                              ? fill(catcher.me ? t.byYou : t.by, { name: catcher.name })
                              : t.wasCaught
                            : !word.used
                              ? t.never
                              : alone
                                ? t.used
                                : t.nobody}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {one.total > 0 && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-1 text-sm text-muted">
                    {(
                      [
                        [VenetianMask, t.yourWords, one.sneak],
                        [Eye, t.catches, one.catches],
                        [Sparkles, messages.battle.party.ai, one.ai],
                      ] as const
                    ).map(
                      ([Icon, name, points], i) =>
                        points > 0 && (
                          <span key={name} className="inline-flex items-center gap-1">
                            <Icon aria-hidden size={16} strokeWidth={1.5} />
                            <span className={i ? "" : "sr-only"}>{name}</span> {signedPoints(points, language)}
                          </span>
                        ),
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className={`mt-6 lg:mt-4 ${panel}`}>
        <h2 className="text-center font-serif text-section font-medium">{t.whole}</h2>
        <div className="mt-2 lg:px-4">
          <Text room={room} story={story} />
        </div>
      </div>
    </div>
  );
}

/** The whole story as a picture, for everyone who wants to keep it. */
function SaveStory({ room, story }: { room: Room; story: Story }) {
  const { language, messages } = useI18n();
  const t = messages.battle.story;
  const { auth } = messages;
  const frame = useRef<HTMLSpanElement>(null);
  const title = story.title?.[language] ?? story.title?.en ?? t.untitled;
  const nameOf = (id: string) => {
    const player = room.players.find((one) => one.id === id);
    return player ? playerName(player, auth.guestName) : "";
  };
  const names = new Intl.ListFormat(language).format([...new Set(story.turns.map(nameOf))].filter(Boolean));
  const review = story.review?.[language] ?? story.review?.en;

  const draw = () =>
    drawStory(
      frame.current!,
      [
        { words: plain("BookedIn"), size: 36, family: "sans", fill: "accent", middle: true, gap: 0 },
        { words: plain(title), size: 72, middle: true, gap: 24 },
        { words: plain(fill(t.toldBy, { names })), size: 34, family: "sans", fill: "muted", middle: true, gap: 8 },
        { words: plain(inLanguage(story.opening, language)), size: 42, gap: 64 },
        ...story.turns.flatMap((_, i) => {
          const part = story.parts.find((one) => one.turn === i + 1 && one.text);
          return [
            ...(part
              ? [
                  {
                    words: part.text.split(" ").map((text, spot) => ({
                      text,
                      marked: story.spots.some((one) => one.turn === i + 1 && one.spot === spot),
                    })),
                    size: 42,
                    gap: 32,
                  },
                ]
              : []),
            ...(story.twist && i + 1 === story.twistAfter
              ? [{ words: plain(inLanguage(story.twist, language)), size: 42, fill: "accent", middle: true, gap: 64, ruled: true }]
              : []),
          ];
        }),
        { words: plain(t.theEnd), size: 48, fill: "accent", middle: true, gap: 64 },
        ...(review
          ? [
              { words: plain(t.critic), size: 32, family: "sans" as const, fill: "muted", middle: true, gap: 48 },
              { words: plain(`“${review}”`), size: 38, middle: true, gap: 8 },
            ]
          : []),
        { words: plain(location.host), size: 32, family: "sans", fill: "muted", middle: true, gap: 48 },
      ],
      "bookedin-story.png",
    );

  return (
    <>
      <span ref={frame} aria-hidden className={`${daylight.day} sr-only`} />
      <PictureSheet
        title={t.save}
        alt={fill(t.pictureOf, { title })}
        text={title}
        icon={Download}
        draw={draw}
      />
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
    <section className="mt-8">
      <p className="text-center text-sm text-muted">{t.whole}</p>
      <h1 className="mt-1 text-center font-serif text-title font-medium text-balance break-words">
        {story.title?.[language] ?? story.title?.en ?? t.untitled}
      </h1>
      <Review story={story} />
      <div className="mt-6 rounded-sheet border-2 border-ink bg-surface px-6 py-6">
        <Text room={room} story={story} />
      </div>
      <SaveStory room={room} story={story} />
    </section>
  );
}
