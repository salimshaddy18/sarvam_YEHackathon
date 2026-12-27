"use client";

import { Check, Mic, Sparkles, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  partySeconds,
  playerName,
  type Party as State,
  type PartyRound,
  type Room,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Avatar } from "./Avatar";
import { EmoteArt, Scraps } from "./Emote";
import css from "./fun.module.css";
import { prepare, useHost } from "./host";
import { Listening } from "./Listening";
import { CountUp, signedPoints } from "./Points";
import { record } from "./recorder";
import { chirp, isMuted, play } from "./sound";
import { TimeBar, useTimeLeft } from "./TimeBar";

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
  const mic = useTalk({ code, party, offset, left, refresh, me });

  // Every screen asks for the points. The server lets one through.
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    fetch(`/battle/${code}/judge`, { method: "POST" })
      .catch(() => {})
      .finally(() => {
        refresh();
        // If the AI failed, this asks again.
        timer = setTimeout(() => setAsked((times) => times + 1), 1500);
      });
    return () => clearTimeout(timer);
  }, [ready, code, refresh, asked]);

  return (
    <>
      <div className="text-center">
        <p className="text-sm text-muted">{fill(battle.roundOf, { round: number, rounds: of })}</p>
        <h1 key={number} className={`mt-1 font-serif text-title font-medium text-balance ${css.stamp}`}>
          {t.kinds[kind].name}
        </h1>
        {number === of && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-highlight px-3 text-sm font-medium text-ink">
            <Sparkles aria-hidden size={16} strokeWidth={1.5} />
            {battle.double}
          </p>
        )}
      </div>
      {phase === "ready" || phase === "talk" || phase === "settle" ? (
        <Talk room={room} party={party} left={left} mic={mic} />
      ) : phase === "show" ? (
        <Show room={room} party={party} left={left} />
      ) : phase === "vote" ? (
        <Vote key={number} room={room} party={party} left={left} me={me} refresh={refresh} />
      ) : phase === "judge" ? (
        <div className="mt-8 text-center">
          <EmoteArt kind="lamp" live className="size-32" />
          <p role="status" className="mt-2 font-serif text-section font-medium text-balance">
            {t.judging}
          </p>
        </div>
      ) : (
        <Reveal
          key={number}
          room={room}
          round={party.rounds.at(-1)!}
          spoken={mic.way === "talk"}
        />
      )}
    </>
  );
}

type Talking = ReturnType<typeof useTalk>;

/** The microphone or the keyboard, and sending what they said. */
function useTalk({
  code,
  party,
  offset,
  left,
  refresh,
  me,
}: {
  code: string;
  party: State;
  offset: number;
  left: number | null;
  refresh: () => void;
  me: string;
}) {
  const { number, phase, changesAt } = party;
  const [way, setWay] = useState<"talk" | "type" | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<"allowMic" | "notHeard" | null>(null);
  /** The last round this player ended here, before the server knows. */
  const [closed, setClosed] = useState(0);
  const typed = useRef<HTMLTextAreaElement>(null);
  const stop = useRef<(() => Promise<void>) | null>(null);
  const finished = closed >= number || party.done.includes(me);
  const open = phase === "talk" && !finished && left !== 0;

  // Leaving the game turns the microphone off.
  useEffect(
    () => () => stream?.getTracks().forEach((track) => track.stop()),
    [stream],
  );

  const turnOn = async () => {
    setProblem(null);
    try {
      setStream(stream ?? (await navigator.mediaDevices.getUserMedia({ audio: true })));
      setWay("talk");
    } catch {
      setProblem("allowMic");
    }
  };

  const post = useCallback(
    async (what: "audio" | "text", value: Blob | string) => {
      const body = new FormData();
      body.set("round", String(number));
      body.set(what, value);
      const ok = await fetch(`/battle/${code}/speak`, { method: "POST", body }).then(
        (response) => response.ok,
        () => false,
      );
      setProblem(ok ? null : "notHeard");
      refresh();
      return ok;
    },
    [code, number, refresh],
  );

  const recording = open && way === "talk" && stream !== null;
  useEffect(() => {
    if (!recording || !stream) return;
    const end = record(stream, async (audio) => void (await post("audio", audio)));
    stop.current = end;
    return () => void end();
  }, [recording, stream, post]);

  const sendTyped = useCallback(async () => {
    const text = typed.current?.value.trim();
    return text ? post("text", text) : true;
  }, [post]);

  // Whatever is typed when the time runs out still counts, once.
  const typing = open && way === "type";
  const late = useRef<{ number: number; sent: Promise<boolean> } | null>(null);
  useEffect(() => {
    if (!typing || late.current?.number === number) return;
    const timer = setTimeout(
      () => (late.current = { number, sent: sendTyped() }),
      Math.max(0, changesAt - Date.now() - offset - 150),
    );
    return () => clearTimeout(timer);
  }, [typing, sendTyped, changesAt, offset, number]);

  const sayDone = useCallback(async () => {
    await fetch(`/battle/${code}/done`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ round: number }),
    }).catch(() => {});
    refresh();
  }, [code, number, refresh]);

  // Once the last words are in, nobody has to wait for more.
  const settling = phase === "settle";
  useEffect(() => {
    if (settling) Promise.all([stop.current?.(), late.current?.sent]).then(sayDone);
  }, [settling, sayDone]);

  const finish = async () => {
    if (way === "type" && !(await sendTyped())) return;
    setClosed(number);
    if (way === "talk") await stop.current?.();
    await sayDone();
  };

  return { way, stream, problem, typed, finished, turnOn, type: () => setWay("type"), finish };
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
  const { way, stream, problem, typed, finished, turnOn, type, finish } = mic;
  const seconds = left === null ? "" : Math.ceil(left / 1000);
  const waiting = phase === "settle" || finished;

  const pickWay = (
    <div className="mt-6 grid gap-2 sm:grid-cols-2">
      <Button type="button" onClick={turnOn} className="gap-2">
        <Mic aria-hidden size={20} strokeWidth={1.5} />
        {battle.debate.useMic}
      </Button>
      <Button type="button" variant="quiet" onClick={type}>
        {battle.debate.typeInstead}
      </Button>
    </div>
  );

  return (
    <>
      <p className="mt-4 text-center text-balance">{t.kinds[kind].ask}</p>
      {topic && (
        <p
          key={number}
          className={`mt-3 rounded-sheet border-2 border-ink bg-surface px-6 py-6 text-center font-serif text-section font-medium text-balance break-words lg:text-title ${css.deal}`}
        >
          {topic[language]}
        </p>
      )}

      {phase === "ready" && (
        <>
          <div className="mt-6 flex items-end justify-center gap-4">
            <EmoteArt kind="lamp" live className="size-20" />
            <p
              role="timer"
              aria-label={fill(battle.startsIn, { seconds })}
              className="min-w-16 text-center font-serif text-display font-medium text-accent tabular-nums"
            >
              <span key={seconds} className={`inline-block ${css.stamp}`}>
                {seconds}
              </span>
            </p>
            <EmoteArt kind="clock" live className="size-20" />
          </div>
          <p className="mt-2 text-center text-balance text-muted">
            {fill(way === "talk" ? t.micReady : way === "type" ? t.typeReady : t.howLong, {
              seconds: partySeconds,
            })}
          </p>
          {!way && pickWay}
        </>
      )}

      {phase === "talk" && !waiting && (
        <>
          <TimeBar left={left} seconds={partySeconds} />
          {!way ? (
            pickWay
          ) : (
            <>
              {way === "talk" ? (
                stream && <Listening stream={stream}>{t.listening}</Listening>
              ) : (
                <textarea
                  key={number}
                  ref={typed}
                  aria-label={t.yourAnswer}
                  placeholder={t.yourAnswer}
                  autoFocus
                  readOnly={left === 0}
                  maxLength={600}
                  rows={3}
                  className="mt-4 w-full rounded-control border border-muted bg-surface px-4 py-3 text-ink"
                />
              )}
              <Button type="button" onClick={finish} disabled={left === 0} className="mt-4 w-full">
                {battle.debate.finish}
              </Button>
            </>
          )}
        </>
      )}

      {waiting && (
        <div className="mt-6 text-center">
          {mine && <p className="font-serif break-words">“{mine}”</p>}
          <p role="status" className="mt-4 text-muted">
            {room.players.length > 1 ? t.waiting : t.judging}
          </p>
          <Crowd room={room} ready={party.done} />
        </div>
      )}
      <p role="alert" className="mt-4 text-center text-sm text-danger">
        {problem && battle.debate[problem]}
      </p>
    </>
  );
}

/** Everyone's seal, with a tick for those who are ready. */
function Crowd({ room, ready }: { room: Room; ready: string[] }) {
  if (room.players.length < 2) return null;
  return (
    <ul aria-hidden className="mt-3 flex flex-wrap justify-center gap-3">
      {room.players.map((player, seat) => {
        const done = ready.includes(player.id);
        return (
          <li key={player.id} className={`relative ${done ? "" : "opacity-40"}`}>
            <Avatar seat={seat} />
            {done && (
              <span
                className={`absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border border-line bg-surface text-accent ${css.stamp}`}
              >
                <Check size={16} strokeWidth={2.5} />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The answers, one at a time, under the spotlight. */
function Show({ room, party, left }: { room: Room; party: State; left: number | null }) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const person = usePeople(room);
  const now = party.changesAt - (left ?? Infinity);
  const at = Math.max(0, party.says.findIndex((say) => say.until > now));
  // At the very end none is left, so the last one stays.
  const index = left === 0 ? party.says.length - 1 : at;
  const say = party.says[index];
  const by = person(say?.by);
  useEffect(() => {
    chirp(null);
  }, [index]);
  if (!say || !by) return null;

  return (
    <div className="mt-6">
      <figure
        key={say.by}
        aria-live="polite"
        className={`rounded-sheet border-2 border-ink bg-surface px-6 py-6 text-center ${css.deal}`}
      >
        <figcaption>
          <span className="flex items-center justify-center gap-2">
            <Avatar seat={by.seat} />
            <span className="min-w-0 font-medium break-words">{by.name}</span>
          </span>
          <span className="mt-3 block text-sm text-balance text-muted">{say.topic[language]}</span>
        </figcaption>
        {say.text ? (
          <blockquote className="mt-3 font-serif text-section font-medium text-balance break-words">
            “{say.text}”
          </blockquote>
        ) : (
          <p className="mt-3 text-muted">{t.silent}</p>
        )}
      </figure>
      <ol aria-hidden className="mt-4 flex justify-center gap-2">
        {party.says.map(({ by }, i) => (
          <li key={by} className={`h-2 w-6 rounded-full ${i <= index ? "bg-accent" : "bg-line"}`} />
        ))}
      </ol>
      <p className="mt-4 text-center text-sm text-balance text-muted">{t.thenVote}</p>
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
  const answers = party.says.filter((say) => say.text);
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
      <TimeBar left={left} seconds={15} done={Boolean(picked)} />
      <h2 className="mt-4 text-center font-serif text-section font-medium text-balance">
        {choices.length ? t.vote : t.noVote}
      </h2>
      {two && <p className="mt-1 text-center text-sm text-balance text-muted">{t.voteTwo}</p>}
      <ul className="mt-4 grid gap-3">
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
                className={`flex w-full items-start gap-3 rounded-sheet border-2 bg-surface px-4 py-3 text-left transition-transform duration-(--fast) ease-glide enabled:cursor-pointer enabled:active:scale-98 ${on ? `border-accent ${css.hop}` : "border-line"} ${own && !two ? "opacity-60" : ""}`}
              >
                <Avatar seat={by.seat} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium break-words">{by.name}</span>
                  <span className="block text-sm text-muted">{say.topic[language]}</span>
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
      <Crowd room={room} ready={party.voted} />
      <p role="alert" className="mt-2 min-h-5 text-center text-sm text-danger">
        {failed && battle.notSent}
      </p>
    </>
  );
}

/** Votes and points, then the joke of the round. */
function Reveal({
  room,
  round,
  spoken,
}: {
  room: Room;
  round: PartyRound;
  /** They answered with their voice, so the host does too. */
  spoken: boolean;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const person = usePeople(room);
  const [joking, setJoking] = useState(false);
  const { joke } = round;
  const box = useRef<HTMLDivElement>(null);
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
    return () => {
      clearTimeout(drum);
      clearTimeout(tell);
    };
    // Once for each round. The joke does not change after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // With many players the joke is below the menu on a phone.
  useEffect(() => {
    if (joking)
      box.current?.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
  }, [joking]);

  const best = round.says[0];
  if (silent)
    return (
      <div className="mt-8 text-center">
        <EmoteArt kind="paper" live className="size-32" />
        <p role="status" className="mt-2 font-serif text-section font-medium text-balance">
          {alone ? t.quietAlone : t.quiet}
        </p>
      </div>
    );

  return (
    <>
      <ul className="mt-6 grid gap-3">
        {round.says.map((say) => {
          const by = person(say.by);
          if (!by) return null;
          const first = say.total > 0 && say.total === best.total && !alone;
          return (
            <li
              key={say.by}
              className={`relative rounded-sheet border-2 bg-surface px-4 py-3 ${first ? "border-accent" : "border-line"} ${css.deal}`}
            >
              {first && <Scraps count={18} far={120} />}
              <div className="flex items-center gap-3">
                <Avatar seat={by.seat} />
                <span className="min-w-0 flex-1 font-medium break-words">{by.name}</span>
                <span className="shrink-0 font-serif text-section font-medium text-accent tabular-nums">
                  <CountUp to={say.total} signed />
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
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
      <div ref={box} role="status" className="scroll-mb-28">
        {joking && joke && <Joke room={room} joke={joke} live />}
      </div>
    </>
  );
}

/** The host leans in and says something funny about one of you. */
function Joke({
  room,
  joke,
  live = false,
}: {
  room: Room;
  joke: NonNullable<PartyRound["joke"]>;
  live?: boolean;
}) {
  const { language, messages } = useI18n();
  const t = messages.battle.party;
  const by = usePeople(room)(joke.by);
  if (!by) return null;
  return (
    <div className="mt-4 flex items-end gap-2">
      <EmoteArt kind="lamp" live={live} className={`shrink-0 size-16 ${live ? "sm:size-24" : ""}`} />
      <p
        className={`min-w-0 flex-1 rounded-sheet rounded-bl-[2px] border-2 border-ink bg-surface px-4 py-3 break-words ${live ? css.stamp : ""}`}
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
              <span className="block text-muted">{say.topic[language]}</span>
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
