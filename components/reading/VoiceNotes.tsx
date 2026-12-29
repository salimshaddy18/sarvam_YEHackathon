"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { speak } from "@/components/library/useVoice";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Select } from "@/components/ui/Select";
import { useI18n } from "@/lib/i18n/client";
import {
  fill,
  isLanguage,
  languageOptions,
  type Language,
} from "@/lib/i18n/languages";
import { getAudio, saveAudio } from "./audio";
import { newId } from "./db";
import { Player } from "./Player";
import type { VoiceNote } from "./storage";
import { useTranslation } from "./useTranslation";

/** Sarvam's quick transcription takes recordings of up to 30 seconds. */
const maxSeconds = 30;

// Kept while the app is open, so hearing a note again costs nothing.
const spokenBefore = new Map<string, Promise<string>>();

/** These words in a voice of that language: the address of the sound. */
function spokenIn(words: string, language: Language) {
  const key = `${language} ${words}`;
  let sound = spokenBefore.get(key);
  if (!sound) {
    sound = speak(words, language)().then(
      ({ audio }) => `data:audio/mpeg;base64,${audio}`,
    );
    spokenBefore.set(key, sound);
    sound.catch(() => spokenBefore.delete(key));
  }
  return sound;
}

type Props = {
  /** They asked to leave a voice note, so the recording begins at once. */
  autoStart?: boolean;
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

export function VoiceNotes({
  autoStart = false,
  notes,
  onAdd,
  onTranscript,
  onDelete,
}: Props) {
  const t = useI18n().messages.marks;
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState({ message: "", failed: false });
  const [writing, setWriting] = useState<string | null>(null);
  /** The language to hear the notes in, or null for the people's own voices. */
  const [hearing, setHearing] = useState<Language | null>(null);
  const translation = useTranslation();
  const spoken = notes.flatMap(({ transcript }) => transcript || []);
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

  const startNow = useEffectEvent(start);
  useEffect(() => {
    if (!autoStart) return;
    const frame = requestAnimationFrame(() => startNow());
    return () => cancelAnimationFrame(frame);
  }, [autoStart]);

  function hearIn(choice: string) {
    const language = isLanguage(choice) ? choice : null;
    setHearing(language);
    if (language) translation.translate(spoken, language);
  }

  const recordButton = (
    <>
      <Button
        variant="quiet"
        type="button"
        onClick={() => (recording ? recorder.current?.stop() : start())}
        className="my-2 w-full"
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
    </>
  );

  return (
    <section aria-label={t.voiceNotes} className="mt-4">
      {autoStart && recordButton}
      {spoken.length > 0 && (
        <div className="flex items-center gap-2 text-muted">
          <span aria-hidden>{t.listenIn}</span>
          <Select
            label={t.listenIn}
            value={hearing ?? "original"}
            options={[
              { value: "original", label: t.originalVoice },
              ...languageOptions,
            ]}
            disabled={translation.busy}
            onChange={hearIn}
            className="min-w-0 flex-1"
          />
        </div>
      )}
      <p role="status" className="text-sm text-muted">
        {translation.busy && t.translating}
      </p>
      {translation.problem && (
        <p role="alert" className="text-sm text-danger">
          {t[translation.problem]}
        </p>
      )}

      <ul className="divide-y divide-line">
        {notes.map((note) => {
          const words = hearing && translation.done[note.transcript];
          return (
            <li key={note.id} className="rise py-3">
              <p className="text-sm text-muted">
                <span className="font-medium text-ink">
                  {note.by?.name ?? t.you}
                </span>
                {words && ` · ${t.aiVoice}`}
              </p>
              <Player
                key={words ? hearing : "original"}
                id={note.id}
                writer={note.by?.id}
                seconds={note.seconds}
                voice={words ? () => spokenIn(words, hearing) : undefined}
              />
              {note.transcript ? (
                <p
                  lang={words ? hearing : undefined}
                  className="mt-1 break-words"
                >
                  {words || note.transcript}
                </p>
              ) : writing === note.id ? (
                <p className="mt-1 text-muted">{t.writing}</p>
              ) : note.by ? null : (
                <button
                  type="button"
                  disabled={writing !== null}
                  onClick={async () => {
                    const audio = await getAudio(note.id).catch(
                      () => undefined,
                    );
                    if (audio) await writeOut(note.id, audio);
                    else say(t.recordingGone, true);
                  }}
                  className="min-h-12 cursor-pointer text-sm font-medium text-accent"
                >
                  {t.writeOut}
                </button>
              )}
              {!note.by && (
                <ConfirmButton
                  label={t.delete}
                  text={t.deleteAsk}
                  keep={t.keep}
                  onYes={() => onDelete(note.id)}
                  className="min-h-12 min-w-12 cursor-pointer text-sm font-medium text-danger"
                />
              )}
            </li>
          );
        })}
      </ul>
      {!autoStart && recordButton}
    </section>
  );
}
