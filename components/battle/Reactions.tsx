"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  isEmote,
  isLegend,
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
import { EmoteArt, Lettering, Scraps } from "./Emote";
import css from "./fun.module.css";
import { chirp } from "./sound";

export type SendSticker = (kind: Sticker) => void;
/** Whether this player turned emotes off, to see and to send, and a way to switch it. */
export type Hush = { on: boolean; toggle: () => void };

/** One button for every emote and phrase. Tap one, and everybody sees it. */
export function EmoteButton({
  send,
  hush,
  awards,
  playing = false,
}: {
  send: SendSticker;
  hush: Hush;
  awards: Award[];
  /** During a game it sits across from the sound button, clear of the books. */
  playing?: boolean;
}) {
  const t = useI18n().messages.battle;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // The special ones first: they were earned, so they should be seen.
  const cast: Emote[] = [
    ...awards.filter(({ have, need }) => have >= need).map(({ emote }) => emote),
    ...emotes,
  ];

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const HushIcon = hush.on ? Eye : EyeOff;

  const pick = (kind: Sticker) => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
    send(kind);
  };

  return (
    <div
      ref={box}
      className={
        playing ? "sticky top-2 z-20 h-0" : `relative shrink-0 ${open ? "z-20" : ""}`
      }
    >
      <button
        ref={button}
        type="button"
        aria-label={t.react}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`relative grid size-12 cursor-pointer place-items-center rounded-full border border-line bg-surface transition-transform duration-(--fast) ease-glide active:scale-90 ${playing ? "-translate-y-3" : ""}`}
      >
        <EmoteArt kind="laugh" className="size-9" />
        {hush.on && (
          <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-accent text-on-accent">
            <EyeOff role="img" aria-label={t.emotesOff} size={16} strokeWidth={1.5} />
          </span>
        )}
      </button>
      {open && (
        <div
          role="group"
          aria-label={t.react}
          className={`rise absolute left-0 w-80 max-w-[calc(100vw-3rem)] rounded-sheet border border-line bg-surface p-3 shadow-float ${playing ? "top-12" : "bottom-full mb-2"}`}
        >
          {hush.on ? (
            <p className="px-3 pt-1 text-center text-sm text-balance">{t.emotesOff}</p>
          ) : (
            <>
              <div className="grid grid-cols-6 justify-items-center">
                {cast.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    aria-label={t.reactions[kind]}
                    onClick={() => pick(kind)}
                    className={`grid size-12 cursor-pointer place-items-center transition-transform duration-(--fast) ease-glide active:scale-90 ${css.tile} legend-tile`}
                  >
                    <EmoteArt kind={kind} className="size-11" />
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {(playing ? phrases : quickPhrases).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => pick(kind)}
                    className="min-h-11 cursor-pointer rounded-full border border-line px-3 text-sm font-medium transition-transform duration-(--fast) ease-glide hover:border-muted active:scale-90"
                  >
                    {t.reactions[kind]}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            type="button"
            onClick={hush.toggle}
            className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border-t border-line pt-2 text-sm font-medium text-muted transition-colors duration-(--fast) hover:text-ink"
          >
            <HushIcon aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
            {hush.on ? t.turnOnEmotes : t.turnOffEmotes}
          </button>
        </div>
      )}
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
      {isLegend(kind) && <Scraps count={20} far={110} />}
      {kind ? (
        <StickerView
          kind={kind}
          live
          // These two reach out to the side, so they face into the screen.
          className={`${isLegend(kind) ? "m-3 size-28 lg:m-10 lg:size-52" : "size-24 lg:size-36"} ${mine && (kind === "dragon" || kind === "quill") ? "-scale-x-100" : ""}`}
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
 * Sends stickers and shows everyone's. They fly past and are gone. The phrases
 * that only exist outside a game go through the chat.
 */
export function useStickers(room: Room, refresh: () => void) {
  const { battle: t, auth } = useI18n().messages;
  const [mine, setMine] = useState<{ id: number; kind: Sticker }[]>([]);
  const [failed, setFailed] = useState(false);
  // Messages from before you came in do not pop up again.
  const [seen] = useState(room.messages.at(-1)?.id ?? 0);
  // Turning them off lasts as long as this room. Ones that came meanwhile stay hidden.
  const [hidden, setHidden] = useState(false);
  const [missed, setMissed] = useState({ reaction: 0, message: 0 });
  const toggle = () => {
    setHidden(!hidden);
    setMissed({
      reaction: Math.max(0, ...room.reactions.map(({ id }) => id)),
      message: room.messages.at(-1)?.id ?? 0,
    });
  };

  const send: SendSticker = async (kind) => {
    if (hidden) return;
    chirp(kind);
    setMine((now) => [...now, { id: (now.at(-1)?.id ?? 0) + 1, kind }].slice(-1));
    const flies = isReaction(kind);
    const sent = await fetch(`/battle/${room.code}/${flies ? "react" : "chat"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(flies ? { kind } : { text: `:${kind}:` }),
      signal: AbortSignal.timeout(8000),
    }).then(
      (response) => response.ok,
      () => false,
    );
    setFailed(!sent);
    if (sent && !flies) refresh();
  };

  const seatOf = (test: (player: Room["players"][number]) => boolean) =>
    Math.max(0, room.players.findIndex(test));
  const flying = room.reactions.flatMap(({ id, kind, by }) => {
    const seat = seatOf((player) => player.id === by);
    const player = room.players[seat];
    return player.id === by && !player.me && !hidden && id > missed.reaction
      ? [{ key: `r${id}`, seat, kind: kind as Sticker | null, text: "", name: playerName(player, auth.guestName) }]
      : [];
  });
  const said = room.messages.slice(-2).flatMap((message) =>
    message.me ||
    message.id <= seen ||
    // What they type still comes through.
    (stickerOf(message.text) && (hidden || message.id <= missed.message))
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
  // Words get a lane of their own, or old ones would pop up again when an emote
  // leaves.
  const latest = (items: typeof said) => [
    ...new Map(items.map((item) => [item.seat, item])).values(),
  ];
  // With two players, your friend always has the first lane.
  const me = seatOf((player) => player.me);
  const laneOf = (seat: number) => (seat > me ? seat - 1 : seat);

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
        {latest(flying).map(({ key, ...item }) => (
          <Pop key={key} lane={laneOf(item.seat)} {...item} />
        ))}
        {latest(said).map(({ key, ...item }) => (
          <Pop key={key} lane={laneOf(item.seat) + 1} {...item} />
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
  return { send, layer, hush: { on: hidden, toggle } };
}
