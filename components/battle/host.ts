"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Language } from "@/lib/i18n/languages";
import { isMuted, onMute, openAudio } from "./sound";

const clips = new Map<string, Promise<AudioBuffer>>();

/** Gets a line ready, so that it can be said at once. */
export function prepare(text: string, language: Language) {
  const key = `${language} ${text}`;
  let clip = clips.get(key);
  if (!clip) {
    clip = fetch("/read/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language, from: language, mood: "host", live: true }),
      signal: AbortSignal.timeout(15_000),
    })
      .then((response) => {
        if (!response.ok) throw new Error("The host has no voice.");
        return response.json();
      })
      .then(({ audio }: { audio: string }) =>
        openAudio().decodeAudioData(
          Uint8Array.from(atob(audio), (letter) => letter.charCodeAt(0)).buffer,
        ),
      );
    clips.set(key, clip);
    // Try again next time.
    clip.catch(() => clips.delete(key));
  }
  return clip;
}

type Line = {
  /** Their microphone. It is off while the host talks, or it would hear that as an answer. */
  mic?: MediaStream | null;
  /** Asked just before the host speaks. True if it is no longer the moment. */
  skip?: () => boolean;
};

/**
 * The voice of the game's host. Only one line at a time: a new one takes over.
 * Without a voice the game goes on, as every line is also on the screen.
 */
export function useHost() {
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);

  return useCallback(async (text: string, language: Language, { mic, skip }: Line = {}) => {
    stop.current();
    if (isMuted()) return;
    let over = false;
    let end = () => {};
    stop.current = () => {
      over = true;
      end();
    };
    try {
      const audio = openAudio();
      const [clip] = await Promise.all([prepare(text, language), audio.resume()]);
      if (over || isMuted() || skip?.()) return;

      const source = audio.createBufferSource();
      const listen = (on: boolean) =>
        mic?.getAudioTracks().forEach((track) => (track.enabled = on));
      const unwatch = onMute(() => isMuted() && end());
      end = () => {
        end = () => {};
        unwatch();
        listen(true);
        source.stop();
      };
      source.buffer = clip;
      source.connect(audio.destination);
      source.onended = () => end();
      listen(false);
      source.start();
    } catch {
      // Then there is only the text.
    }
  }, []);
}
