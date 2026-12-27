"use client";

import { Lock } from "lucide-react";
import { useEffect, useState } from "react";
import {
  isEmote,
  isReaction,
  emotes,
  phrases,
  playerName,
  quickPhrases,
  stickerOf,
  type Award,
  type Emote,
  type Sticker,
  type Room,
} from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { Avatar } from "./Avatar";
import daylight from "./daylight.module.css";
import { EmoteArt, Lettering } from "./Emote";
import css from "./fun.module.css";
import { chirp } from "./sound";

export type SendSticker = (kind: Sticker) => void;

/** The cast, ready to send. `all` also shows what is still locked. */
export function EmoteTray({
  send,
  awards,
  guest = false,
  all = false,
}: {
  send: SendSticker;
  awards: Award[];
  /** Tells guests to make an account instead of how to win one. */
  guest?: boolean;
  all?: boolean;
}) {
  const t = useI18n().messages.battle;
  const [hint, setHint] = useState("");
  const shut = awards.filter(({ have, need }) => have < need);
  // The special ones first: they were earned, so they should be seen.
  const open: Emote[] = [
    ...awards.filter((award) => !shut.includes(award)).map((award) => award.emote),
    ...emotes,
  ];
  return (
    <>
      <div
        role="group"
        aria-label={t.react}
        className={
          all
            ? "grid grid-cols-6 justify-items-center gap-1"
            : "flex snap-x overflow-x-auto [scrollbar-width:none]"
        }
      >
        {open.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-label={t.reactions[kind]}
            onClick={() => {
              setHint("");
              send(kind);
            }}
            className={`grid size-12 shrink-0 cursor-pointer snap-start place-items-center transition-transform duration-(--fast) ease-glide active:scale-90 ${all ? "" : "mx-auto"} ${css.tile}`}
          >
            <EmoteArt kind={kind} className="size-10" />
          </button>
        ))}
        {all &&
          shut.map(({ emote }) => (
            <button
              key={emote}
              type="button"
              aria-label={`${t.reactions[emote]}. ${t.locked}`}
              onClick={() =>
                setHint(
                  guest
                    ? t.awardsGuest
                    : `${t.awards[emote].name}: ${t.awards[emote].how}`,
                )
              }
              className="relative grid size-12 cursor-pointer place-items-center"
            >
              <EmoteArt kind={emote} className="size-10 opacity-40 grayscale" />
              <span className="absolute right-0 bottom-0 grid size-5 place-items-center rounded-full border border-line bg-surface text-muted">
                <Lock aria-hidden size={12} strokeWidth={1.5} />
              </span>
            </button>
          ))}
      </div>
      {all && (
        <p role="status" className="text-center text-sm text-muted">
          {hint}
        </p>
      )}
    </>
  );
}

/** Things people say all the time. Each player reads them in their language. */
export function PhraseRow({
  send,
  all = false,
}: {
  send: SendSticker;
  all?: boolean;
}) {
  const t = useI18n().messages.battle;
  return (
    <div
      className={`mt-2 flex gap-2 ${all ? "-mx-3 overflow-x-auto px-3 [scrollbar-width:none]" : "flex-wrap justify-center"}`}
    >
      {(all ? quickPhrases : phrases).map((kind) => (
        <button
          key={kind}
          type="button"
          onClick={() => send(kind)}
          className="min-h-11 shrink-0 cursor-pointer rounded-full border border-line bg-surface px-4 text-sm font-medium transition-transform duration-(--fast) ease-glide hover:-rotate-2 hover:border-muted active:scale-90"
        >
          {t.reactions[kind]}
        </button>
      ))}
    </div>
  );
}

/** A sticker as it looks anywhere: a character, or big ribbon lettering. */
export function StickerView({
  kind,
  live,
  className = "size-24 lg:size-36",
}: {
  kind: Sticker;
  live?: boolean;
  className?: string;
}) {
  const t = useI18n().messages.battle;
  if (isEmote(kind))
    return (
      <>
        <EmoteArt kind={kind} live={live} className={className} />
        <span className="sr-only">{t.reactions[kind]}</span>
      </>
    );
  return (
    <span
      className={`${daylight.day} inline-block -rotate-3 rounded-control border-2 border-ink bg-highlight px-4 py-2 text-center font-serif text-section font-medium text-ink`}
    >
      <Lettering text={t.reactions[kind]} />
    </span>
  );
}

// Friends arrive at the top on phones, away from the books. On wide screens
// they use the empty margins.
const spots = {
  theirs: [
    "left-2 top-8 lg:left-6 lg:top-1/4",
    "left-28 top-8 lg:left-6 lg:top-1/2",
  ],
  mine: [
    "right-2 top-8 lg:right-6 lg:top-1/4",
    "right-2 top-8 lg:right-6 lg:top-1/2",
  ],
};

/** Something a player just sent, right on top of the game. */
function Pop({
  lane,
  mine = false,
  name,
  seat,
  kind,
  text,
}: {
  lane: number;
  mine?: boolean;
  name: string;
  seat: number;
  kind: Sticker | null;
  text: string;
}) {
  // Yours already made its sound when you tapped it.
  useEffect(() => {
    if (!mine) chirp(kind);
  }, [mine, kind]);
  return (
    <div
      className={`absolute flex max-w-60 flex-col ${mine ? "items-end" : "items-start"} ${spots[mine ? "mine" : "theirs"][lane % 2]} ${css.pop} ${kind ? "" : css.long}`}
    >
      {kind ? (
        <StickerView
          kind={kind}
          live
          // These two reach out to the side, so they face into the screen.
          className={`size-24 lg:size-36 ${mine && (kind === "dragon" || kind === "quill") ? "-scale-x-100" : ""}`}
        />
      ) : (
        <span className="line-clamp-4 rounded-sheet rounded-bl-[2px] border-2 border-ink bg-surface px-4 py-2 font-medium break-words shadow-float">
          <Lettering text={text} />
        </span>
      )}
      <span className="mt-1 flex max-w-full items-center gap-1 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-sm font-medium">
        <Avatar seat={seat} small />
        <span className="truncate">{name}</span>
      </span>
    </div>
  );
}

/**
 * Sends stickers and shows everyone's. During a game they fly past. Before and
 * after one they also stay in the chat, so nobody misses them.
 */
export function useStickers(room: Room, refresh: () => void) {
  const { battle: t, auth } = useI18n().messages;
  const [mine, setMine] = useState<{ id: number; kind: Sticker }[]>([]);
  const [failed, setFailed] = useState(false);
  // Messages from before you came in do not pop up again.
  const [seen] = useState(room.messages.at(-1)?.id ?? 0);
  const playing = room.status === "playing";

  const send: SendSticker = async (kind) => {
    chirp(kind);
    setMine((now) => [...now, { id: (now.at(-1)?.id ?? 0) + 1, kind }].slice(-1));
    const inGame = playing && isReaction(kind);
    const sent = await fetch(`/battle/${room.code}/${inGame ? "react" : "chat"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inGame ? { kind } : { text: `:${kind}:` }),
      signal: AbortSignal.timeout(8000),
    }).then(
      (response) => response.ok,
      () => false,
    );
    setFailed(!sent);
    if (sent && !inGame) refresh();
  };

  const seatOf = (test: (player: Room["players"][number]) => boolean) =>
    Math.max(0, room.players.findIndex(test));
  const flying = room.reactions.flatMap(({ id, kind, by }) => {
    const seat = seatOf((player) => player.id === by);
    const player = room.players[seat];
    return player.id === by && !player.me
      ? [{ key: `r${id}`, seat, kind: kind as Sticker | null, text: "", name: playerName(player, auth.guestName) }]
      : [];
  });
  const said = room.messages.slice(-2).flatMap((message) =>
    message.me || message.id <= seen
      ? []
      : [
          {
            key: `m${message.id}`,
            seat: seatOf((player) => player.username === message.username),
            kind: stickerOf(message.text),
            text: message.text,
            name: playerName(message, auth.guestName),
          },
        ],
  );

  // One at a time from each player: a new one takes the place of the last.
  const latest = new Map([...said, ...flying].map((item) => [item.seat, item]));

  const layer = (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      >
        {mine.map(({ id, kind }) => (
          <Pop
            key={id}
            mine
            lane={id}
            kind={kind}
            text=""
            name={t.you}
            seat={seatOf((player) => player.me)}
          />
        ))}
        {[...latest.values()].map(({ key, ...item }) => (
          <Pop key={key} lane={item.seat} {...item} />
        ))}
      </div>
      {/* The chat reads out its own messages. */}
      <ul role="log" className="sr-only">
        {flying.map(({ key, kind, name }) => (
          <li key={key}>{kind && `${name}: ${t.reactions[kind]}`}</li>
        ))}
      </ul>
      <p
        role="status"
        className={
          failed
            ? "fixed inset-x-6 bottom-28 z-30 mx-auto w-fit rounded-control border border-line bg-surface px-4 py-2 text-center text-sm shadow-float"
            : "sr-only"
        }
      >
        {failed && t.notSent}
      </p>
    </>
  );
  return { send, layer };
}
