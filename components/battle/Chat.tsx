"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { playerName, stickerOf, type Award, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { Avatar } from "./Avatar";
import { EmoteArt } from "./Emote";
import css from "./fun.module.css";
import {
  EmoteTray,
  PhraseRow,
  StickerView,
  type SendSticker,
} from "./Reactions";

/** Talk before and after a game. It is closed during one. */
export function Chat({
  room,
  refresh,
  sticker,
  awards,
}: {
  room: Room;
  refresh: () => void;
  sticker: SendSticker;
  awards: Award[];
}) {
  const { battle: t, auth } = useI18n().messages;
  const list = useRef<HTMLUListElement>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const guest = room.players.some(
    ({ me, username }) => me && username.startsWith("guest_"),
  );
  const last = room.messages.at(-1)?.id;
  // Only messages that arrive while you watch jump in.
  const [seen] = useState(last ?? 0);

  // Keep the newest message in view.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [last]);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    const sent = await fetch(`/battle/${room.code}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(8000),
    }).then(
      (response) => response.ok,
      () => false,
    );
    setSending(false);
    setFailed(!sent);
    if (!sent) return;
    // Keep anything they typed while it was being sent.
    setText((now) => (now === text ? "" : now));
    refresh();
  };

  return (
    <section className="mt-8 overflow-hidden rounded-sheet border border-line bg-surface">
      <h2 className="flex items-center gap-3 bg-accent px-4 py-2 font-serif text-section font-medium text-on-accent">
        <EmoteArt kind="wow" className="size-10 shrink-0" />
        {t.chat}
      </h2>
      {room.messages.length === 0 ? (
        <div className="grid h-64 place-content-center justify-items-center gap-2 px-6 text-center">
          <EmoteArt kind="heart" live className="size-24" />
          <p className="text-muted">{t.noMessages}</p>
        </div>
      ) : (
        <ul
          ref={list}
          role="log"
          aria-label={t.chat}
          tabIndex={0}
          className="paper flex h-72 flex-col gap-1 overflow-y-auto overscroll-contain px-3 py-4"
        >
          {room.messages.map((message, index) => {
            const kind = stickerOf(message.text);
            const same = (other?: { username: string }) =>
              other?.username === message.username;
            // One name and one seal for each run of messages.
            const starts = !same(room.messages[index - 1]);
            const ends = !same(room.messages[index + 1]);
            const seat = room.players.findIndex(same);
            return (
              <li
                key={message.id}
                className={`flex items-end gap-2 first:mt-auto ${message.me ? "flex-row-reverse" : ""} ${starts ? "mt-3" : ""} ${message.id > seen ? css.word : ""}`}
              >
                {!message.me && (
                  <span className="w-8 shrink-0">
                    {ends && <Avatar seat={Math.max(0, seat)} small />}
                  </span>
                )}
                <div
                  className={`flex max-w-[80%] min-w-0 flex-col ${message.me ? "items-end" : "items-start"}`}
                >
                  <span
                    className={
                      starts && !message.me
                        ? "mb-1 text-sm font-medium text-muted"
                        : "sr-only"
                    }
                  >
                    {message.me ? t.you : playerName(message, auth.guestName)}
                  </span>
                  {kind ? (
                    <span className="p-1">
                      <StickerView
                        kind={kind}
                        live={message.id > seen}
                        className="size-20"
                      />
                    </span>
                  ) : (
                    <p
                      className={`max-w-full rounded-sheet px-4 py-2 break-words ${
                        message.me
                          ? `bg-ink text-paper ${ends ? "rounded-br-[2px]" : ""}`
                          : `border border-line bg-surface ${ends ? "rounded-bl-[2px]" : ""}`
                      }`}
                    >
                      {message.text}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="border-t border-line p-3">
        <EmoteTray send={sticker} awards={awards} guest={guest} all />
        <PhraseRow send={sticker} all />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="mt-3 flex items-center gap-2"
        >
          <input
            name="message"
            aria-label={t.message}
            placeholder={t.message}
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-invalid={failed || undefined}
            aria-describedby={failed ? "message-note" : undefined}
            autoComplete="off"
            enterKeyHint="send"
            maxLength={300}
            className="h-12 min-w-0 flex-1 rounded-full border border-muted bg-paper px-4 text-ink placeholder:text-muted"
          />
          <button
            aria-label={t.send}
            disabled={sending || !text.trim()}
            className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-ink text-paper transition-transform duration-(--fast) ease-glide active:scale-90 disabled:cursor-default disabled:opacity-60"
          >
            <SendHorizontal aria-hidden size={20} strokeWidth={1.5} />
          </button>
        </form>
        {failed && (
          <p id="message-note" role="alert" className="mt-2 text-sm text-danger">
            {t.notSent}
          </p>
        )}
      </div>
    </section>
  );
}
