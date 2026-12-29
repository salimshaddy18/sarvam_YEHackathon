"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { explainChapter, type Problem } from "@/app/(app)/read/relay/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";
import { fill } from "@/lib/i18n/languages";
import { saveAudio } from "../audio";
import { db, myId, newId } from "../db";
import { ask } from "../sarvam-client";
import { useStored } from "../storage";
import { longest, maxClips, shortest, type Clip } from "./shared";

/** Sarvam's quick transcription takes up to 30 seconds. */
const maxSeconds = 30;

const emptyDraft: { text: string; clips: Clip[] } = { text: "", clips: [] };

/** Saved for the listener to hear. Returns false if it could not be. */
async function share(id: string, audio: Blob) {
  await saveAudio(id, audio).catch(() => {});
  const me = await myId();
  const sent = await db()
    ?.storage.from("voice-notes")
    .upload(`${me}/${id}`, audio, { contentType: audio.type.split(";")[0] });
  return Boolean(sent && !sent.error);
}

/**
 * The teacher's turn: talk or type, check the words, send. What they have so
 * far is kept in the browser, so it is the same beside the book and outside.
 */
export function Explain({
  relayId,
  chapter,
  sampleOf,
  onSent,
}: {
  relayId: string;
  chapter: number;
  /** The book, when they practise alone. Then they can try it with a sample. */
  sampleOf?: string;
  onSent?: () => void;
}) {
  const { language, messages } = useI18n();
  const t = messages.relay;
  const [draft, saveDraft] = useStored(
    `bookedin:relay:${relayId}:${chapter}`,
    emptyDraft,
  );
  const { text, clips } = draft ?? emptyDraft;
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [writing, setWriting] = useState(false);
  const [sampling, setSampling] = useState(false);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sending, start] = useTransition();
  const recorder = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);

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
      if (passed >= maxSeconds - 1) recorder.current?.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  const writeOut = async (audio: Blob, length: number) => {
    setWriting(true);
    const id = newId();
    if (await share(id, audio))
      saveDraft((now) => ({
        clips: [...now.clips, { id, seconds: length }],
      }));
    else setNote(messages.marks.recordingNotSaved);
    const body = new FormData();
    body.set("audio", audio);
    const heard = await fetch("/read/transcribe", { method: "POST", body })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
    if (heard?.transcript)
      saveDraft((now) => ({
        text: `${now.text} ${heard.transcript}`.trim().slice(0, longest),
      }));
    else setNote(heard ? messages.marks.noWords : messages.marks.writingFailed);
    setWriting(false);
  };

  const record = async () => {
    setNote("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (gone.current) return release();
      const parts: Blob[] = [];
      const began = Date.now();
      const media = new MediaRecorder(stream);
      media.ondataavailable = (event) => parts.push(event.data);
      media.onstop = () => {
        // Also when they close the panel: the words still reach the draft.
        release();
        setRecording(false);
        writeOut(
          new Blob(parts, { type: media.mimeType }),
          Math.max(1, Math.round((Date.now() - began) / 1000)),
        );
      };
      recorder.current = media;
      media.start();
      setSeconds(0);
      setRecording(true);
    } catch {
      setNote(messages.marks.allowMic);
    }
  };

  /** The summary of the chapter stands in for what they would have said. */
  const trySample = async () => {
    setNote("");
    setSampling(true);
    try {
      const { summary } = await ask<{ summary: string }>(
        `/api/books/${sampleOf}/chapters/${chapter}/summary`,
        { language },
      );
      saveDraft(() => ({ text: summary.slice(0, longest) }));
    } catch {
      setNote(messages.reader.summaryFailed);
    }
    setSampling(false);
  };

  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        event.preventDefault();
        setProblem(null);
        start(async () => {
          const failed = await steady(explainChapter, () => "checkFailed" as const)(relayId, text, clips);
          setProblem(failed);
          if (failed) return;
          saveDraft(() => emptyDraft);
          onSent?.();
        });
      }}
    >
      <Button
        type="button"
        variant="quiet"
        className="w-full"
        disabled={!recording && (writing || clips.length >= maxClips)}
        onClick={() => (recording ? recorder.current?.stop() : record())}
      >
        {recording
          ? fill(messages.marks.stopRecording, { seconds, max: maxSeconds })
          : writing
            ? messages.marks.writing
            : t.record}
      </Button>
      {sampleOf && !text && !recording && (
        <button
          type="button"
          disabled={sampling || writing}
          onClick={trySample}
          className="mt-1 min-h-11 w-full cursor-pointer text-sm font-medium text-accent"
        >
          {sampling ? t.sampling : t.sample}
        </button>
      )}
      <p role="status" className="text-sm text-danger">
        {note}
      </p>
      <label className="mt-2 block text-sm text-muted">
        {t.explanation}
        <textarea
          value={text}
          onChange={(event) => {
            const { value } = event.target;
            saveDraft(() => ({ text: value }));
          }}
          maxLength={longest}
          rows={onSent ? 3 : 8}
          className={`mt-1 w-full rounded-control border border-line bg-surface p-3 text-base text-ink ${onSent ? "lg:min-h-64" : ""}`}
        />
      </label>
      <Button
        className="mt-4 w-full"
        disabled={
          sending || writing || recording || text.trim().length < shortest
        }
      >
        {sending ? t.sending : t.send}
      </Button>
      <p role="status" className="mt-2 text-danger">
        {problem && t[problem]}
      </p>
    </form>
  );
}
