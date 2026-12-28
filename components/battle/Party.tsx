"use client";

import { Check, Sparkles, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  partySeconds,
  playerName,
  type Party as State,
  type PartyRound,
  type Room,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill, inLanguage } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import stage from "./arena.module.css";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { prepare, useHost } from "./host";
import { CountUp, signedPoints } from "./Points";
import { Microphone } from "./scenes";
import { chirp, isMuted, play } from "./sound";
import { Audience, panel, Stage } from "./Stage";
import { Answer, PickWay, useJudge, useTalk, type Talking } from "./Talking";
import { Clock, lastSeconds, useTimeLeft } from "./TimeBar";

/** Finds a player's name and seat. Null for someone who left. */
export function usePeople(room: Room) {
  const { battle, auth } = useI18n().messages;
  return (id: string | undefined) => {
    const seat = room.players.findIndex((player) => player.id === id);
    const player = room.players[seat];
    return player
      ? { seat, me: player.me, name: player.me ? battle.you : playerName(player, auth.guestName) }
      : null;
  };
}

/** A Topic Battle while it is played: talk, watch the answers, vote, laugh. */
export function Party({
  room,
  party,
  offset,
  refresh,
}: {
  room: Room;
  party: State;
  offset: number;
  refresh: () => void;
}) {
  const { battle } = useI18n().messages;
  const t = battle.party;
  const { code } = room;
  const { number, of, kind, phase, changesAt, ready } = party;
  const left = useTimeLeft(changesAt, offset);
  const me = room.players.find((player) => player.me)?.id ?? "";
  const mic = useTalk({
    code,
    number,
    phase: phase === "talk" || phase === "settle" ? phase : null,
    done: party.done.includes(me),
    changesAt,
    offset,
    left,
    refresh,
  });

  useJudge(code, ready, refresh);

  // Behind the curtain: before a round, and while the AI writes its joke.
  const shut = phase === "ready" || phase === "judge";
  // The host's joke comes a moment after the points.
  const [joked, setJoked] = useState(0);
  const onJoke = useCallback(() => setJoked(number), [number]);
  const laughing = phase === "reveal" && joked === number;
  const tense = phase === "talk" && left !== null && left <= lastSeconds;
  const spot = phase === "show" ? spotOf(party, left) : null;

  return (
    <Stage
      room={room}
      number={number}
      of={of}
      label={kind === "read" ? battle.quiz.final : undefined}
      title={t.kinds[kind].name}
      shut={shut}
      dim={phase === "show"}
      done={phase === "vote" ? party.voted : phase === "talk" || phase === "settle" ? party.done : undefined}
      front={
        <Audience
          at={`${number}${phase}${spot?.index}`}
          {...(laughing
            ? { mood: "laugh", says: t.crowd.laugh }
            : spot?.say?.text
              ? { mood: "clap", says: t.crowd.bravo }
              : tense
                ? { mood: "tense", says: battle.keeper.hurry }
                : { says: phase === "ready" && kind !== "read" ? t.crowd.ready : undefined })}
        />
      }
    >
      {(phase === "talk" || phase === "settle" || phase === "vote") && (
        <Microphone className="absolute bottom-0 left-12 hidden h-64 lg:block" />
      )}
      <div className="mx-auto max-w-[640px]">
      {phase === "ready" || phase === "talk" || phase === "settle" ? (
        <Talk room={room} party={party} left={left} mic={mic} />
      ) : phase === "show" ? (
        <Show room={room} party={party} left={left} />
      ) : phase === "vote" ? (
        <Vote key={number} room={room} party={party} left={left} me={me} refresh={refresh} />
      ) : phase === "judge" ? (
        <div className="mt-6 text-center">
          <EmoteArt kind="lamp" live className="size-32 lg:size-48" />
          <p role="status" className={`mx-auto mt-2 w-fit font-serif text-section font-medium text-balance ${panel}`}>
            {t.judging}
          </p>
        </div>
      ) : (
        <Reveal
          key={number}
          room={room}
          round={party.rounds.at(-1)!}
          spoken={mic.way === "talk"}
          onJoke={onJoke}
        />
      )}
      </div>
    </Stage>
  );
}

/** Whose answer is on stage right now. */
function spotOf(party: State, left: number | null) {
  const now = party.changesAt - (left ?? Infinity);
  const at = Math.max(0, party.says.findIndex((say) => say.until > now));
  // At the very end none is left, so the last one stays.
  const index = left === 0 ? party.says.length - 1 : at;
  return { index, say: party.says[index] };
}

/** Your prompt, and twenty seconds to answer it. */
function Talk({
  room,
  party,
  left,
  mic,
}: {
  room: Room;
  party: State;
  left: number | null;
  mic: Talking;
}) {
  const { language, messages } = useI18n();
  const { battle } = messages;
  const t = battle.party;
  const { kind, phase, number, topic, mine } = party;
  const { way, problem, finished } = mic;
  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const waiting = phase === "settle" || finished;

  return (
    <>
      {topic && (
        <div key={`${number}${phase === "ready"}`} className={`mt-4 rounded-control bg-surface px-4 py-3 text-center lg:px-8 lg:py-4 ${stage.hung}`}>
          <p className="text-sm text-balance text-muted lg:text-base">{t.kinds[kind].ask}</p>
          <p className="mt-1 font-serif text-section font-medium text-balance break-words lg:text-title">
            {inLanguage(topic, language)}
          </p>
        </div>
      )}

      {phase === "ready" && (
        <div className={`mt-4 text-center ${panel}`}>
          <p
            role="timer"
            aria-label={fill(battle.startsIn, { seconds })}
            className="font-serif text-display font-medium text-accent tabular-nums"
          >
            <span key={seconds} className={`inline-block ${css.stamp}`}>
              {seconds}
            </span>
          </p>
          <p className="text-balance text-muted">
            {fill(way === "talk" ? t.micReady : way === "type" ? t.typeReady : t.howLong, {
              seconds: partySeconds,
            })}
          </p>
          {!way && (
            <div className="*:mt-3">
              <PickWay mic={mic} />
            </div>
          )}
        </div>
      )}

      {phase === "talk" && !waiting && (
        <>
          <Clock left={left} seconds={partySeconds} />
          <div className={`mt-2 *:first:mt-0 ${panel}`}>
            <Answer mic={mic} number={number} left={left} label={t.yourAnswer} />
          </div>
        </>
      )}

      {waiting && (
        <div className={`mt-4 text-center ${panel}`}>
          {mine && <p className="font-serif break-words lg:text-section">“{mine}”</p>}
          <p role="status" className="mt-1 text-muted">
            {room.players.length > 1 ? t.waiting : t.judging}
          </p>
        </div>
      )}
      {problem && (
        <p role="alert" className="mx-auto mt-2 w-fit rounded-control bg-surface px-3 py-1 text-center text-sm text-danger">
          {battle.debate[problem]}
        </p>
      )}
    </>
  );
}

/** The answers, one at a time, under the spotlight. */
function Show({ room, party, left }: { room: Room; party: State; left: number | null }) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const person = usePeople(room);
  const { index, say } = spotOf(party, left);
  const by = person(say?.by);
  useEffect(() => {
    chirp(null);
  }, [index]);
  if (!say || !by) return null;

  return (
    <div className="mt-4 text-center">
      <figure key={say.by} aria-live="polite">
        <div className={`rounded-sheet bg-surface px-4 py-3 lg:px-8 lg:py-4 ${stage.speech} ${css.deal}`}>
          <p className="text-sm text-balance text-muted">{inLanguage(say.topic, language)}</p>
          {say.text ? (
            <blockquote
              className={`mt-2 font-serif font-medium text-balance break-words ${say.text.length > 240 ? "" : say.text.length > 90 ? "sm:text-section" : "text-section lg:text-title"}`}
            >
              “{say.text}”
            </blockquote>
          ) : (
            <p className="mt-2 font-serif text-section">{t.silent}</p>
          )}
        </div>
        <figcaption className="mt-5">
          <span className="flex items-end justify-center">
            <span className={`rounded-full ring-4 ring-ink ${stage.arrive}`}>
              <Avatar seat={by.seat} big />
            </span>
            <Microphone className="-ml-4 h-28 lg:h-32" />
          </span>
          <span className="mt-1 inline-block max-w-full rounded-control bg-surface px-3 font-medium break-words">
            {by.name}
          </span>
        </figcaption>
      </figure>
      <ol aria-hidden className="mx-auto mt-2 flex w-fit gap-2 rounded-full bg-surface p-1">
        {party.says.map(({ by }, i) => (
          <li key={by} className={`h-2 w-6 rounded-full ${i <= index ? "bg-accent" : "bg-line"}`} />
        ))}
      </ol>
      <p className="sr-only">{t.thenVote}</p>
    </div>
  );
}

/** Tap the answer you liked best. */
function Vote({
  room,
  party,
  left,
  me,
  refresh,
}: {
  room: Room;
  party: State;
  left: number | null;
  me: string;
  refresh: () => void;
}) {
  const { language, messages } = useI18n();
  const { battle } = messages;
  const t = battle.party;
  const person = usePeople(room);
  const [picked, setPicked] = useState(party.vote);
  const [failed, setFailed] = useState(false);
  const two = party.says.length === 2;
  // Your own comes last, so the ones you can pick are at the top.
  const answers = party.says
    .filter((say) => say.text)
    .toSorted((a, b) => Number(a.by === me) - Number(b.by === me));
  const choices = answers.filter((say) => two || say.by !== me);

  const vote = async (player: string) => {
    const before = picked;
    setPicked(player);
    setFailed(false);
    play("tick");
    const ok = await fetch(`/battle/${room.code}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ round: party.number, player }),
    }).then(
      (response) => response.ok,
      () => false,
    );
    if (!ok) {
      setPicked(before);
      setFailed(true);
    }
    refresh();
  };

  return (
    <>
      <Clock left={left} seconds={15} done={Boolean(picked)} />
      <div className="mt-3 text-center">
        <h2 className="mx-auto w-fit rounded-control bg-surface px-3 font-serif text-section font-medium text-balance">
          {choices.length ? t.vote : t.noVote}
        </h2>
        {two && <p className="mx-auto w-fit rounded-control bg-surface px-3 pb-1 text-sm text-balance text-muted">{t.voteTwo}</p>}
      </div>
      <ul className={`mt-3 grid gap-2 lg:gap-3 ${answers.length > 3 ? "lg:grid-cols-2" : ""}`}>
        {answers.map((say) => {
          const by = person(say.by);
          const on = picked === say.by;
          const own = say.by === me;
          if (!by) return null;
          return (
            <li key={say.by}>
              <button
                type="button"
                aria-pressed={on}
                disabled={left === 0 || (own && !two)}
                onClick={() => vote(say.by)}
                className={`flex w-full items-start gap-3 rounded-control border-3 bg-surface px-3 py-2 text-left lg:px-4 lg:py-3 transition-transform duration-(--fast) ease-glide enabled:cursor-pointer enabled:active:scale-98 ${on ? `border-accent ${css.hop}` : "border-ink"} ${own && !two ? "text-muted" : ""}`}
              >
                <Avatar seat={by.seat} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium break-words">{by.name}</span>
                  <span className="block text-sm text-muted">{inLanguage(say.topic, language)}</span>
                  <span className="mt-1 line-clamp-4 block font-serif break-words">“{say.text}”</span>
                </span>
                <span
                  aria-hidden
                  className={`grid size-6 shrink-0 place-items-center self-center rounded-full border-2 ${on ? "border-accent bg-accent text-on-accent" : "border-line"} ${own && !two ? "invisible" : ""}`}
                >
                  {on && <Check size={16} strokeWidth={2.5} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {failed && (
        <p role="alert" className="mx-auto mt-2 w-fit rounded-control bg-surface px-3 py-1 text-sm text-danger">
          {battle.notSent}
        </p>
      )}
    </>
  );
}

/** Votes and points, then the joke of the round. */
function Reveal({
  room,
  round,
  spoken,
  onJoke,
}: {
  room: Room;
  round: PartyRound;
  /** They answered with their voice, so the host does too. */
  spoken: boolean;
  /** The joke is out, so everyone may laugh. */
  onJoke: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const person = usePeople(room);
  const [joking, setJoking] = useState(false);
  const { joke } = round;
  const alone = room.players.length < 2;
  const silent = !round.says.some((say) => say.text);
  const say = useHost();

  useEffect(() => {
    play("right");
    if (spoken && silent) say(alone ? t.quietAlone : t.quiet, language);
    if (!joke) return;
    // The joke as it is on the screen. It is in English if translating it failed.
    const line = joke.text[language] ?? joke.text.en ?? "";
    const its = joke.text[language] ? language : "en";
    if (spoken && !isMuted()) prepare(line, its).catch(() => {});
    const drum = setTimeout(() => play("drum"), 1400);
    const tell = setTimeout(() => {
      setJoking(true);
      if (spoken) say(line, its);
    }, 3000);
    // They need a moment to read it. The host's voice needs the quiet.
    const laugh = setTimeout(() => {
      onJoke();
      if (!spoken) chirp("laugh");
    }, 5000);
    return () => {
      clearTimeout(drum);
      clearTimeout(tell);
      clearTimeout(laugh);
    };
    // Once for each round. The joke does not change after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const best = round.says[0];
  if (silent)
    return (
      <div className="mt-8 text-center">
        <EmoteArt kind="paper" live className="size-32 lg:size-48" />
        <p role="status" className={`mx-auto mt-2 w-fit font-serif text-section font-medium text-balance ${panel}`}>
          {alone ? t.quietAlone : t.quiet}
        </p>
      </div>
    );

  return (
    <>
      {/* Always here, so that screen readers hear it arrive. */}
      <div role="status">{joke && <Joke room={room} joke={joke} live hush={!joking} />}</div>
      <ul className={`mt-3 grid gap-2 ${round.says.length > 3 ? "lg:grid-cols-2" : ""}`}>
        {round.says.map((say) => {
          const by = person(say.by);
          if (!by) return null;
          const first = say.total > 0 && say.total === best.total && !alone;
          return (
            <li
              key={say.by}
              className={`relative rounded-control border-3 bg-surface px-3 py-2 ${first ? "border-accent" : "border-ink"} ${css.deal}`}
            >
              {first && <Scraps count={18} far={120} />}
              <div className="flex items-center gap-3">
                <Avatar seat={by.seat} />
                <span className="min-w-0 flex-1 font-medium break-words">{by.name}</span>
                <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                  <CountUp to={say.total} signed />
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                {!alone && (
                  <span className="inline-flex items-center gap-1">
                    <Users aria-hidden size={16} strokeWidth={1.5} />
                    {t.votes} {signedPoints(say.votes, language)}
                    <span aria-hidden className="ml-1 flex -space-x-2">
                      {say.from.map((id) => {
                        const voter = person(id);
                        return voter && <Avatar key={id} seat={voter.seat} small />;
                      })}
                    </span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Sparkles aria-hidden size={16} strokeWidth={1.5} />
                  {t.ai} {signedPoints(say.ai, language)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The host leans in and says something funny about one of you. */
function Joke({
  room,
  joke,
  live = false,
  hush = false,
}: {
  room: Room;
  joke: NonNullable<PartyRound["joke"]>;
  live?: boolean;
  /** Not told yet. It already takes its place, so nothing jumps later. */
  hush?: boolean;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const by = usePeople(room)(joke.by);
  if (!by) return null;
  return (
    <div className={`flex items-end gap-2 ${live ? "mt-3" : "mt-4"}`}>
      <EmoteArt kind="lamp" live={live} className={`shrink-0 ${live ? "size-20 lg:size-32" : "size-16"}`} />
      <p
        className={`min-w-0 flex-1 rounded-sheet rounded-bl-[2px] border-2 border-ink bg-surface px-4 py-3 break-words ${hush ? "invisible" : live ? css.stamp : ""}`}
      >
        <span className="block text-sm font-medium text-accent">
          {by.me ? t.toYou : fill(t.toPlayer, { name: by.name })}
        </span>
        <span className={`font-serif ${live ? "font-medium sm:text-section" : ""}`}>
          {joke.text[language] ?? joke.text.en}
        </span>
      </p>
    </div>
  );
}

/** The best answer and the joke of every round, once the game is over. */
export function Moments({ room }: { room: Room }) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const person = usePeople(room);
  const rounds = room.party?.rounds.filter((round) => round.says.some((say) => say.text)) ?? [];
  if (rounds.length === 0) return null;
  const line = (say: PartyRound["says"][number]) => {
    const by = person(say.by);
    return (
      by && (
        <figure key={say.by} className="mt-3 flex gap-3">
          <Avatar seat={by.seat} />
          <div className="min-w-0 flex-1">
            <figcaption className="text-sm">
              <span className="font-medium break-words">{by.name}</span>
              <span className="block text-muted">{inLanguage(say.topic, language)}</span>
            </figcaption>
            <blockquote className={`mt-1 break-words ${say.text ? "font-serif" : "text-muted"}`}>
              {say.text ? `“${say.text}”` : t.silent}
            </blockquote>
          </div>
        </figure>
      )
    );
  };

  return (
    <section className="mt-12">
      <h2 className="font-serif text-section font-medium">{t.moments}</h2>
      <ol className="mt-2 divide-y divide-line">
        {rounds.map((round) => {
          const [best, ...rest] = round.says;
          return (
            <li key={round.number} className="py-6">
              <h3 className="font-medium">{t.kinds[round.kind].name}</h3>
              {line(best)}
              {round.joke && <Joke room={room} joke={round.joke} />}
              {rest.length > 0 && (
                <details className="mt-2">
                  <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm font-medium text-accent">
                    {t.more}
                  </summary>
                  {rest.map(line)}
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
