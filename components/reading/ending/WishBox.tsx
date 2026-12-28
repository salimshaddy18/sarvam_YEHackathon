"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { record } from "@/components/battle/recorder";
import { useI18n } from "@/lib/i18n/client";
import { longest } from "./shared";

/** Only one microphone listens at a time. */
let stopOther: (() => void) | null = null;

/** One question, answered by typing or speaking. */
export function WishBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (change: (now: string) => string) => void;
}) {
  const { messages } = useI18n();
  const t = messages.ending;
  const [state, setState] = useState<"idle" | "listening" | "writing">("idle");
  const [note, setNote] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const gone = useRef(false);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      stop.current?.();
    };
  }, []);

  const hear = async (audio: Blob) => {
    const body = new FormData();
    body.set("audio", audio);
    const heard = await fetch("/read/transcribe", { method: "POST", body })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
    if (gone.current) return;
    if (heard?.transcript)
      onChange((now) =>
        `${now} ${heard.transcript}`.trim().slice(0, longest),
      );
    else setNote(heard ? messages.marks.noWords : messages.marks.writingFailed);
  };

  const listen = async () => {
    setNote("");
    stopOther?.();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (gone.current) return release();
      const end = record(stream, hear);
      stop.current = async () => {
        stop.current = null;
        if (!gone.current) setState("writing");
        const sent = end();
        release();
        await sent;
        if (!gone.current) setState("idle");
      };
      stopOther = () => stop.current?.();
      setState("listening");
    } catch {
      setNote(messages.marks.allowMic);
    }
  };

  const Icon = state === "listening" ? Square : Mic;
  return (
    <div className="mt-6">
      <label className="block font-medium">
        {label}
        <textarea
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            onChange(() => next);
          }}
          maxLength={longest}
          rows={3}
          className="mt-2 w-full rounded-control border border-line bg-surface p-3 text-base font-normal text-ink"
        />
      </label>
      <button
        type="button"
        disabled={state === "writing"}
        onClick={() => (state === "listening" ? stop.current?.() : listen())}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-medium text-accent"
      >
        <Icon aria-hidden size={20} strokeWidth={1.5} />
        {state === "listening"
          ? t.stop
          : state === "writing"
            ? messages.marks.writing
            : t.speak}
      </button>
      <p role="status" className="text-sm text-danger">
        {note}
      </p>
    </div>
  );
}
