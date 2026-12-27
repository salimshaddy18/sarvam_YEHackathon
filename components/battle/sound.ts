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

/** Sounds that follow the moves in fun.module.css, in seconds. */
export const acts: Record<string, (to: BaseAudioContext) => void> = {
  // A breath in, "ha ha ha", and the pages flapping along.
  laugh: (to) => {
    air(to, { after: 0.18, length: 0.32, from: 900, until: 2600, loud: 0.1 });
    [430, 470, 440, 410, 380, 340, 300].forEach((pitch, i) => {
      const after = 0.52 + i * 0.156;
      air(to, { after, length: 0.07, from: 1800, loud: 0.12 });
      voice(to, { after: after + 0.03, pitch, until: pitch * 0.8, loud: 0.55 - i * 0.05 });
      if (i % 2) air(to, { after, length: 0.12, from: 3200, loud: 0.1 });
    });
  },
  // A deep breath in, a growl, the fire, and a last puff of smoke.
  dragon: (to) => {
    air(to, { after: 0.25, length: 0.6, from: 250, until: 1100, loud: 0.25 });
    voice(to, { after: 0.85, length: 1, pitch: 95, until: 55, mouth: 320, loud: 0.4 });
    air(to, { after: 0.9, length: 1, from: 1600, until: 300, loud: 0.5, low: true });
    air(to, { after: 0.95, length: 0.8, from: 2600, until: 900, loud: 0.12 });
    air(to, { after: 1.95, length: 0.2, from: 700, loud: 0.15 });
  },
  // Six claps and a cheer.
  clap: (to) => {
    [0.57, 0.83, 1.09, 1.35, 1.61, 1.87].forEach((after, i) => {
      air(to, { after, length: 0.09, from: 1100 + (i % 2) * 300, loud: 1, hit: true });
      air(to, { after: after + 0.012, length: 0.07, from: 2200, loud: 0.5, hit: true });
    });
    voice(to, { after: 2, length: 0.4, pitch: 420, until: 640, mouth: 1200, loud: 0.3 });
  },
  // Lub-dub, lub-dub, and a small harp.
  heart: (to) => {
    [0.95, 1.4, 1.85].forEach((after) => {
      voice(to, { after, length: 0.14, pitch: 130, until: 80, mouth: 220, loud: 0.7 });
      voice(to, { after: after + 0.16, length: 0.12, pitch: 105, until: 70, mouth: 200, loud: 0.5 });
    });
    [523, 659, 784, 1047].forEach((pitch, i) => note(to, pitch, 0.5 + i * 0.08, 0.6));
  },
  // The crown lands, a fanfare, and two taps of the staff.
  king: (to) => {
    air(to, { after: 0.34, length: 0.15, from: 260, loud: 0.8, low: true, hit: true });
    note(to, 1760, 0.35, 0.3);
    [392, 392, 523, 659].forEach((pitch, i) => {
      const after = 0.85 + [0, 0.15, 0.3, 0.45][i];
      voice(to, { after, length: i === 3 ? 0.55 : 0.14, pitch, until: pitch, mouth: 1400, loud: 0.45 });
    });
    [1.92, 2.18].forEach((after) =>
      air(to, { after, length: 0.12, from: 420, loud: 0.8, low: true, hit: true }),
    );
  },
  // A gasp, a rising hoot, and the glasses landing.
  wow: (to) => {
    air(to, { after: 0.7, length: 0.22, from: 900, until: 3000, loud: 0.35 });
    voice(to, { after: 0.93, length: 0.5, pitch: 300, until: 620, mouth: 650, loud: 0.6 });
    voice(to, { after: 1.5, length: 0.3, pitch: 420, until: 330, mouth: 600, loud: 0.4 });
    note(to, 2093, 1.58, 0.12);
    note(to, 2637, 1.66, 0.2);
  },
  // Quiet crackles, a roar of flame, and more crackles.
  fire: (to) => {
    air(to, { after: 0.8, length: 1.2, from: 300, until: 1500, loud: 0.55, low: true });
    air(to, { after: 0.84, length: 0.3, from: 700, until: 2400, loud: 0.4 });
    voice(to, { after: 0.86, length: 0.9, pitch: 120, until: 85, mouth: 420, loud: 0.35 });
    [0.15, 0.32, 0.4, 1.1, 1.24, 1.42, 1.5, 1.7, 1.93, 2.05, 2.3].forEach((after) =>
      air(to, { after, length: 0.025, from: 3000, loud: 0.5, hit: true }),
    );
  },
  // Two sniffs, a wail that breaks into sobs, one last sniff.
  cry: (to) => {
    [0.15, 0.38, 2.15].forEach((after) =>
      air(to, { after, length: 0.14, from: 1500, until: 3200, loud: 0.25 }),
    );
    [0.76, 1.08, 1.38, 1.68].forEach((after, i) =>
      voice(to, { after, length: 0.3, pitch: 620 - i * 50, until: 400 - i * 30, mouth: 1000, loud: 0.45 - i * 0.06 }),
    );
  },
  // Pop! Munch, munch, munch, gulp, and a wink.
  worm: (to) => {
    voice(to, { after: 0.12, length: 0.12, pitch: 180, until: 620, mouth: 700, loud: 0.6 });
    [1.18, 1.38, 1.6].forEach((after) => {
      air(to, { after, length: 0.09, from: 1900, loud: 0.6, hit: true });
      air(to, { after: after + 0.06, length: 0.06, from: 2800, loud: 0.3, hit: true });
    });
    voice(to, { after: 1.85, length: 0.18, pitch: 280, until: 110, mouth: 400, loud: 0.7 });
    note(to, 1568, 2.24, 0.25);
  },
  // Two cuts through the air, and steel on steel.
  quill: (to) => {
    [0.8, 1.42].forEach((after, i) => {
      air(to, { after, length: 0.18, from: 1400, until: 5200, loud: 0.45 });
      [2637, 3520, 4430].forEach((pitch) => note(to, pitch + i * 180, after + 0.15, 0.4));
    });
    air(to, { after: 1.9, length: 0.3, from: 900, until: 3000, loud: 0.2 });
  },
  // A far-off moan, BOO, and a giggle.
  ghost: (to) => {
    voice(to, { after: 0.05, length: 0.45, pitch: 260, until: 400, mouth: 500, loud: 0.35 });
    voice(to, { after: 0.45, length: 0.4, pitch: 400, until: 250, mouth: 500, loud: 0.3 });
    voice(to, { after: 0.93, length: 0.6, pitch: 330, until: 190, mouth: 480, loud: 0.95 });
    air(to, { after: 0.93, length: 0.4, from: 700, loud: 0.3 });
    [560, 620, 540, 600].forEach((pitch, i) =>
      voice(to, { after: 1.72 + i * 0.12, length: 0.09, pitch, until: pitch * 0.85, mouth: 1000, loud: 0.3 }),
    );
  },
  // The fuse, the bang, and pages coming down.
  boom: (to) => {
    air(to, { length: 1, from: 3500, until: 5000, loud: 0.12 });
    air(to, { after: 1, length: 1.2, from: 1100, until: 70, loud: 1.3, low: true, hit: true });
    voice(to, { after: 1, length: 0.6, pitch: 110, until: 40, mouth: 160, loud: 0.8 });
    [1.5, 1.68, 1.85, 2.05].forEach((after) =>
      air(to, { after, length: 0.12, from: 2600, loud: 0.12 }),
    );
  },
  // A last few words, the thud, a squeal from the speakers, and tapping toes.
  mic: (to) => {
    [0.1, 0.34, 0.57, 0.8].forEach((after, i) =>
      voice(to, { after, length: 0.16, pitch: 190 - i * 12, until: 150, mouth: 700 + (i % 2) * 500, loud: 0.5 }),
    );
    air(to, { after: 1.48, length: 0.3, from: 300, until: 60, loud: 1.1, low: true, hit: true });
    air(to, { after: 1.87, length: 0.15, from: 260, until: 80, loud: 0.6, low: true, hit: true });
    voice(to, { after: 1.52, length: 0.35, pitch: 1900, until: 2300, mouth: 2100, loud: 0.12 });
    [2.13, 2.34].forEach((after) => air(to, { after, length: 0.05, from: 900, loud: 0.4, hit: true }));
  },
};

export function chirp(kind: string | null) {
  if (muted()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    if (kind && acts[kind]) acts[kind](audio);
    // A plain message, or a phrase
    else [587, 784].forEach((pitch, i) => note(audio!, pitch, i * 0.09, 0.14));
  } catch {
    // The game works without sound.
  }
}

export function play(sound: "right" | "wrong" | "tick" | "end" | "drum" | "win" | "best") {
  if (muted()) return;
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
