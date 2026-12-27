"use client";

import { useSyncExternalStore } from "react";
import { isEmote } from "@/lib/battle/shared";

// The game makes its small sounds on the spot. Only the emotes have files.

const key = "battle-muted";
const listeners = new Set<() => void>();
let audio: AudioContext | undefined;

export const isMuted = () => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

/** Calls back when sound is switched on or off, until you stop it. */
export function onMute(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The one place where the game's sounds come from. */
export const openAudio = () => (audio ??= new AudioContext());

/** Whether sound is off on this device, and a way to switch it. */
export function useMuted() {
  const off = useSyncExternalStore(
    onMute,
    isMuted,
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

function note(to: BaseAudioContext, pitch: number, after: number, length: number) {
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

/** A rush of air that swells and fades: a page, a breath or a flame. A `hit` starts at once: a clap or a bang. */
function air(
  to: BaseAudioContext,
  { after = 0, length = 0.25, from = 2400, until = 0, loud = 0.25, low = false, hit = false } = {},
) {
  const start = to.currentTime + after;
  const noise = to.createBuffer(1, to.sampleRate * length, to.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] =
      (Math.random() * 2 - 1) *
      (hit
        ? Math.exp((-6 * i) / samples.length)
        : Math.sin((Math.PI * i) / samples.length));
  const source = to.createBufferSource();
  const filter = to.createBiquadFilter();
  const volume = to.createGain();
  source.buffer = noise;
  filter.type = low ? "lowpass" : "bandpass";
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(until || from, start + length);
  volume.gain.value = loud;
  source.connect(filter).connect(volume).connect(to.destination);
  source.start(start);
}

/** A throat: a buzzing note shaped by a mouth. */
function voice(
  to: BaseAudioContext,
  { after = 0, length = 0.12, pitch = 300, until = 300, mouth = 900, loud = 0.3 },
) {
  const start = to.currentTime + after;
  const buzz = to.createOscillator();
  const filter = to.createBiquadFilter();
  const volume = to.createGain();
  buzz.type = "sawtooth";
  buzz.frequency.setValueAtTime(pitch, start);
  buzz.frequency.exponentialRampToValueAtTime(until, start + length);
  filter.type = "bandpass";
  filter.frequency.value = mouth;
  filter.Q.value = 1.5;
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(loud, start + length * 0.25);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
  buzz.connect(filter).connect(volume).connect(to.destination);
  buzz.start(start);
  buzz.stop(start + length);
}

const clips = new Map<string, Promise<AudioBuffer>>();
let playing: AudioBufferSourceNode | undefined;

/**
 * Plays an emote's own sound from public/sounds. Each is mixed to follow
 * the character's moves, so one that loads late skips ahead to where they are.
 * Made from CC0 and public domain recordings (OpenGameArt, Wikimedia Commons).
 */
async function clip(to: AudioContext, kind: string) {
  const start = performance.now();
  let loading = clips.get(kind);
  if (!loading) {
    loading = fetch(`/sounds/${kind}.mp3`)
      .then((response) => {
        if (!response.ok) throw new Error(`No sound for ${kind}`);
        return response.arrayBuffer();
      })
      .then((data) => to.decodeAudioData(data));
    clips.set(kind, loading);
    // Try again next time.
    loading.catch(() => clips.delete(kind));
  }
  // A page may not make a sound before the first tap. Then it is too late for this one.
  const [buffer] = await Promise.all([loading, to.resume()]);
  const late = (performance.now() - start) / 1000;
  if (isMuted() || late >= buffer.duration) return;
  // The end of the unlock sound rings on under the character it sets free.
  if (kind !== "unlock") playing?.stop();
  const volume = to.createGain();
  volume.gain.value = kind === "unlock" ? 0.3 : 0.4;
  const source = to.createBufferSource();
  source.buffer = buffer;
  source.connect(volume).connect(to.destination);
  source.start(0, late);
  if (kind !== "unlock") playing = source;
}

/** The sound of an emote, or two notes for a message or anything else. */
export function chirp(kind: string | null) {
  if (isMuted()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    if (kind === "unlock" || isEmote(kind)) clip(audio, kind).catch(() => {});
    else [587, 784].forEach((pitch, i) => note(audio!, pitch, i * 0.09, 0.14));
  } catch {
    // The game works without sound.
  }
}

export function play(sound: "right" | "wrong" | "tick" | "end" | "drum" | "win" | "best") {
  if (isMuted()) return;
  // Phones that can vibrate do. Others ignore it.
  if (sound === "right") navigator.vibrate?.(20);
  if (sound === "wrong") navigator.vibrate?.([30, 40, 30]);
  if (sound === "win") navigator.vibrate?.([60, 60, 60, 60, 200]);
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    if (sound === "right") {
      air(audio);
      note(audio, 660, 0.05, 0.3);
    } else if (sound === "wrong") note(audio, 150, 0, 0.25);
    else if (sound === "tick") note(audio, 990, 0, 0.06);
    else if (sound === "drum")
      for (let i = 0; i < 24; i++)
        air(audio, { after: i * 0.06, length: 0.08, from: 220, loud: 0.15 + i * 0.03, low: true, hit: true });
    else if (sound === "best")
      [784, 988, 1175, 1568].forEach((pitch, i) => note(audio!, pitch, i * 0.08, 0.5));
    else if (sound === "win") {
      // Trumpets, a cymbal, and applause.
      [523, 523, 523, 698, 880, 1047].forEach((pitch, i) => {
        const after = [0, 0.13, 0.26, 0.42, 0.62, 0.82][i];
        voice(audio!, { after, length: i === 5 ? 0.9 : 0.18, pitch, until: pitch, mouth: 1500, loud: 0.35 });
        note(audio!, pitch / 2, after, i === 5 ? 0.9 : 0.2);
      });
      air(audio, { after: 0.82, length: 1.1, from: 5000, loud: 0.2, hit: true });
      for (let i = 0; i < 22; i++)
        air(audio, { after: 1 + i * 0.075, length: 0.06, from: 1000 + ((i * 7) % 5) * 250, loud: 0.3, hit: true });
    } else [523, 659, 784].forEach((pitch, i) => note(audio!, pitch, i * 0.12, 0.5));
  } catch {
    // The game works without sound.
  }
}
