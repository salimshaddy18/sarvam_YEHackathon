"use client";

import { SendHorizontal } from "lucide-react";
import { useState } from "react";
import { isEmote, playerName, stickerOf, type Award, type Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import css from "./fun.module.css";
import { EmoteButton, type Hush, type SendSticker } from "./Reactions";

/** One line to talk on, while waiting and after a game. */
export function Chat({
  room,
  refresh,
  send: sendSticker,
  hush,
  awards,
}: {
  room: Room;
  refresh: () => void;
  send: SendSticker;
  hush: Hush;
  awards: Award[];
}) {
  const { battle: t, auth } = useI18n().messages;
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // Only messages that arrive while you watch jump in.
  const [seen] = useState(room.messages.at(-1)?.id ?? 0);
  // Just the last few. Emotes fly over the screen and leave nothing here.
  const lines = room.messages
    .flatMap((message) => {
      const kind = stickerOf(message.text);
      if (kind && isEmote(kind)) return [];
      return [{ ...message, text: kind ? t.reactions[kind] : message.text }];
    })
    .slice(-3);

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
    <section aria-label={t.chat} className="mt-6">
      <ul role="log" aria-label={t.chat} className="grid gap-1 not-empty:mb-3">
        {lines.map((message) => (
          <li
            key={message.id}
            className={`min-w-0 break-words ${message.id > seen ? css.word : ""}`}
          >
            <span className="font-medium">
              {message.me ? t.you : playerName(message, auth.guestName)}
            </span>{" "}
            <span className="text-muted">{message.text}</span>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex items-center gap-2"
      >
        <EmoteButton send={sendSticker} hush={hush} awards={awards} />
        <div className="relative min-w-0 flex-1">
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
            maxLength={120}
            className="h-12 w-full rounded-full border border-muted bg-surface pr-12 pl-4 text-ink placeholder:text-muted"
          />
          {text.trim() && (
            <button
              aria-label={t.send}
              disabled={sending}
              className="absolute top-0.5 right-0.5 grid size-11 cursor-pointer place-items-center rounded-full text-accent transition-transform duration-(--fast) ease-glide active:scale-90 disabled:opacity-60"
            >
              <SendHorizontal aria-hidden size={20} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </form>
      {failed && (
        <p id="message-note" role="alert" className="mt-2 text-sm text-danger">
          {t.notSent}
        </p>
      )}
    </section>
  );
}
