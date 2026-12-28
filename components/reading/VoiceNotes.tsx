"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { getAudio, saveAudio } from "./audio";
import { newId } from "./db";
import type { VoiceNote } from "./storage";

/** Sarvam's quick transcription takes recordings of up to 30 seconds. */
const maxSeconds = 30;

type Props = {
  notes: VoiceNote[];
  onAdd: (note: Pick<VoiceNote, "id" | "seconds" | "transcript">) => boolean;
  onTranscript: (id: string, transcript: string) => void;
  onDelete: (id: string) => void;
};

async function transcribe(audio: Blob) {
  const body = new FormData();
  body.set("audio", audio);
  const response = await fetch("/read/transcribe", { method: "POST", body });
  const result = await response.json();
  if (!response.ok) throw new Error(result.problem);
  return result.transcript as string;
}

export function VoiceNotes({ notes, onAdd, onTranscript, onDelete }: Props) {
  const t = useI18n().messages.marks;
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState({ message: "", failed: false });
  const [writing, setWriting] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const starting = useRef(false);
  const gone = useRef(false);

  // Closing the sheet throws away an unfinished recording and frees the mic.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000);
      setSeconds(passed);
      // Stop a little early so the file never runs over the limit.
      if (passed >= maxSeconds - 1) recorder.current?.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  const say = (message: string, failed = false) =>
    setStatus({ message, failed });

  const writeOut = async (id: string, audio: Blob) => {
    setWriting(id);
    say("");
    try {
      const text = await transcribe(audio);
      if (text) onTranscript(id, text);
      else say(t.noWords, true);
    } catch (error) {
      say(
        error instanceof Error && error.message === "no-key"
          ? t.writingNotSetUp
          : t.writingFailed,
        true,
      );
    }
    setWriting(null);
  };

  const start = async () => {
    if (starting.current) return;
    starting.current = true;
    say("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (gone.current) return release();

      const chunks: Blob[] = [];
      const began = Date.now();
      const media = new MediaRecorder(stream);
      media.ondataavailable = (event) => chunks.push(event.data);
      media.onstop = async () => {
        release();
        if (gone.current) return;
        setRecording(false);
        const audio = new Blob(chunks, { type: media.mimeType });
        const id = newId();
        const length = Math.max(1, Math.round((Date.now() - began) / 1000));
        try {
          await saveAudio(id, audio);
        } catch {
          return say(t.recordingNotSaved, true);
        }
        if (!onAdd({ id, seconds: length, transcript: "" }))
          return say(t.recordingNotSaved, true);
        await writeOut(id, audio);
      };
      recorder.current = media;
      media.start();
      setSeconds(0);
      setRecording(true);
    } catch {
      say(t.allowMic, true);
    } finally {
      starting.current = false;
    }
  };

  return (
    <section aria-label={t.voiceNotes} className="mt-4">
      <Button
        variant="quiet"
        type="button"
        onClick={() => (recording ? recorder.current?.stop() : start())}
        className="w-full"
      >
        {recording
          ? fill(t.stopRecording, { seconds, max: maxSeconds })
          : t.record}
      </Button>
      <p
        role="status"
        className={`text-sm ${status.failed ? "text-danger" : "text-muted"}`}
      >
        {status.message}
      </p>

      <ul className="divide-y divide-line">
        {notes.map((note) => (
          <li key={note.id} className="rise py-2">
            <Player id={note.id} writer={note.by?.id} />
            {note.by && (
              <p className="text-sm font-medium">{note.by.name}</p>
            )}
            {note.transcript ? (
              <p className="mt-1 break-words">{note.transcript}</p>
            ) : writing === note.id ? (
              <p className="mt-1 text-muted">{t.writing}</p>
            ) : note.by ? null : (
              <button
                type="button"
                disabled={writing !== null}
                onClick={async () => {
                  const audio = await getAudio(note.id).catch(() => undefined);
                  if (audio) await writeOut(note.id, audio);
                  else say(t.recordingGone, true);
                }}
                className="min-h-12 cursor-pointer text-sm font-medium text-accent"
              >
                {t.writeOut}
              </button>
            )}
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted">
                {fill(note.by ? t.theirVoiceNote : t.voiceNote, {
                  seconds: note.seconds,
                })}
              </span>
              {!note.by && (
                <ConfirmButton
                  label={t.delete}
                  text={t.deleteAsk}
                  keep={t.keep}
                  onYes={() => onDelete(note.id)}
                  className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
                />
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Player({ id, writer }: { id: string; writer?: string }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    let made = "";
    let left = false;
    getAudio(id, writer)
      .then((audio) => {
        if (!audio || left) return;
        made = URL.createObjectURL(audio);
        setUrl(made);
      })
      .catch(() => {});
    return () => {
      left = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id, writer]);

  return <audio controls src={url || undefined} className="h-12 w-full" />;
}
