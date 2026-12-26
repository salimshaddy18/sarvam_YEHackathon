"use client";

import { useSyncExternalStore } from "react";

// Small sounds made on the spot, so there are no audio files to load.

const key = "battle-muted";
const listeners = new Set<() => void>();
let audio: AudioContext | undefined;

const muted = () => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

/** Whether sound is off on this device, and a way to switch it. */
export function useMuted() {
  const off = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    muted,
    () => false,
  );
  const toggle = () => {
    try {
      localStorage.setItem(key, off ? "0" : "1");
    } catch {
      // Private windows may refuse. Then the sound stays as it is.
    }
    listeners.forEach((listener) => listener());
  };
  return [off, toggle] as const;
}

function note(to: AudioContext, pitch: number, after: number, length: number) {
  const wave = to.createOscillator();
  const volume = to.createGain();
  const start = to.currentTime + after;
  wave.type = "triangle";
  wave.frequency.value = pitch;
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
  wave.connect(volume).connect(to.destination);
  wave.start(start);
  wave.stop(start + length);
}

/** A page being turned: a short, soft rush of air. */
function pageTurn(to: AudioContext) {
  const length = 0.25;
  const air = to.createBuffer(1, to.sampleRate * length, to.sampleRate);
  const samples = air.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] =
      (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / samples.length);
  const source = to.createBufferSource();
  const filter = to.createBiquadFilter();
  const volume = to.createGain();
  source.buffer = air;
  filter.type = "bandpass";
  filter.frequency.value = 2400;
  volume.gain.value = 0.25;
  source.connect(filter).connect(volume).connect(to.destination);
  source.start();
}

/** A little voice for each sticker. Null is a plain message. */
const voices: Record<string, number[]> = {
  laugh: [740, 620, 740, 620, 740],
  clap: [880, 0, 880, 0, 880],
  heart: [523, 659, 880],
  wow: [330, 990],
  fire: [196, 294, 392],
  cry: [520, 440, 370, 294],
  ghost: [220, 262, 330, 262, 220],
  quill: [1175, 0, 1568],
  boom: [98, 82, 65],
  worm: [440, 554, 440, 659],
  dragon: [147, 131, 110, 98],
  king: [392, 523, 659, 784],
};
export function chirp(kind: string | null) {
  if (muted()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    (voices[kind ?? ""] ?? [587, 784]).forEach((pitch, i) => {
      if (pitch) note(audio!, pitch, i * 0.09, 0.14);
    });
  } catch {
    // The game works without sound.
  }
}

export function play(sound: "right" | "wrong" | "tick" | "end") {
  if (muted()) return;
  // Phones that can vibrate do. Others ignore it.
  if (sound === "right") navigator.vibrate?.(20);
  if (sound === "wrong") navigator.vibrate?.([30, 40, 30]);
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    if (sound === "right") {
      pageTurn(audio);
      note(audio, 660, 0.05, 0.3);
    } else if (sound === "wrong") note(audio, 150, 0, 0.25);
    else if (sound === "tick") note(audio, 990, 0, 0.06);
    else [523, 659, 784].forEach((pitch, i) => note(audio!, pitch, i * 0.12, 0.5));
  } catch {
    // The game works without sound.
  }
}
