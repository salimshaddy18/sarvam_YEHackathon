import { sentences } from "@/components/reading/speech";

/** What a live talk is doing right now. */
export type LivePhase =
  "starting" | "listening" | "hearing" | "thinking" | "speaking";

type Hooks = {
  /** Voice to text. Empty when nobody spoke. */
  hear: (audio: Blob) => Promise<string>;
  /** What the book answers. Null when no answer came. */
  reply: (text: string) => Promise<string | null>;
  /** A short text as mp3, in base64. */
  voice: (text: string) => Promise<string>;
  onPhase: (phase: LivePhase) => void;
  /** How loud it is right now, from 0 to 1: the reader's voice, or the book's. */
  onLevel: (level: number) => void;
  onProblem: (problem: "notHeard" | "noVoice" | null) => void;
  /** Nobody spoke for a long time. */
  onIdle: () => void;
};

export type Live = {
  say: (text: string) => void;
  mute: (muted: boolean) => void;
  /** Stops the book in the middle of a sentence, and listens. */
  interrupt: () => void;
  end: () => void;
};

/** This much silence means they have finished, in seconds. */
const pause = 0.9;
/** Sarvam takes up to 30 seconds at a time. */
const longest = 27;
const idleAfter = 90;
const sentRate = 16_000;

// Hands over the sound from the microphone in pieces. It is only a few lines,
// so it needs no file of its own.
const worklet = `registerProcessor("listen", class extends AudioWorkletProcessor {
  size = 0; parts = [];
  process([input]) {
    if (input[0]) {
      this.parts.push(input[0].slice()); this.size += input[0].length;
      if (this.size >= 1536) {
        const all = new Float32Array(this.size); let at = 0;
        for (const part of this.parts) { all.set(part, at); at += part.length; }
        this.port.postMessage(all, [all.buffer]); this.parts = []; this.size = 0;
      }
    }
    return true;
  }
});`;

const loudness = (samples: Float32Array) =>
  Math.sqrt(
    samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length,
  );

/** One wav file, at the rate Sarvam likes. */
function toWav(frames: Float32Array[], rate: number) {
  const step = rate / sentRate;
  const all = new Float32Array(frames.reduce((n, one) => n + one.length, 0));
  let at = 0;
  for (const frame of frames) {
    all.set(frame, at);
    at += frame.length;
  }
  const length = Math.floor(all.length / step);
  const view = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (offset: number, value: string) =>
    [...value].forEach((letter, index) =>
      view.setUint8(offset + index, letter.charCodeAt(0)),
    );
  text(0, "RIFF");
  view.setUint32(4, 36 + length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sentRate, true);
  view.setUint32(28, sentRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, length * 2, true);
  for (let index = 0; index < length; index++) {
    const from = Math.floor(index * step);
    const to = Math.max(from + 1, Math.floor((index + 1) * step));
    let sum = 0;
    for (let i = from; i < to; i++) sum += all[i];
    const sample = Math.max(-1, Math.min(1, sum / (to - from)));
    view.setInt16(44 + index * 2, sample * 0x7fff, true);
  }
  return new Blob([view], { type: "audio/wav" });
}

/** The first sentence alone, so the book starts to speak soon. */
function inPieces(text: string) {
  const [first = "", ...rest] = sentences(text);
  const pieces = [first];
  for (const sentence of rest) {
    const last = pieces.length - 1;
    if (last > 0 && pieces[last].length + sentence.length < 220)
      pieces[last] += sentence;
    else pieces.push(sentence);
  }
  return pieces.map((piece) => piece.trim()).filter(Boolean);
}

/**
 * A talk by voice, with no buttons to press. It hears when the reader stops
 * speaking, gets an answer, says it aloud and listens again. Call it from a
 * tap, or phones will not play any sound. Fails without a microphone.
 */
export async function startLive(hooks: Hooks): Promise<Live> {
  const context = new AudioContext();
  let stream: MediaStream | undefined;
  try {
    void context.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      // Without these, the book would hear itself and answer.
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    const file = URL.createObjectURL(
      new Blob([worklet], { type: "text/javascript" }),
    );
    await context.audioWorklet.addModule(file);
    URL.revokeObjectURL(file);
  } catch (error) {
    stream?.getTracks().forEach((track) => track.stop());
    void context.close();
    throw error;
  }
  const microphone = stream;

  let phase: LivePhase = "starting";
  let muted = false;
  let ended = false;
  // Goes up when the talk moves on, so older answers know to give up.
  let run = 0;
  let playing: AudioBufferSourceNode | null = null;

  let frames: Float32Array[] = [];
  let kept = 0;
  let speaking = false;
  let loudFor = 0;
  let quietFor = 0;
  let idleFor = 0;
  /** How loud the room itself is. */
  let room = 0.004;

  const enter = (next: LivePhase) => {
    if (ended) return;
    phase = next;
    hooks.onPhase(next);
  };
  const forget = () => {
    frames = [];
    kept = loudFor = quietFor = idleFor = 0;
    speaking = false;
  };
  const hush = () => {
    run += 1;
    playing?.stop();
    playing = null;
  };
  const listen = () => {
    forget();
    enter("listening");
  };

  const output = context.createAnalyser();
  output.fftSize = 512;
  output.connect(context.destination);
  const heard = new Float32Array(output.fftSize);

  const play = (sound: AudioBuffer) =>
    new Promise<void>((resolve) => {
      const source = context.createBufferSource();
      source.buffer = sound;
      source.connect(output);
      source.onended = () => resolve();
      playing = source;
      source.start();
    });

  async function say(text: string) {
    const mine = ++run;
    const sounds = inPieces(text).map(async (piece) => {
      const mp3 = atob(await hooks.voice(piece));
      const bytes = Uint8Array.from(mp3, (letter) => letter.charCodeAt(0));
      return context.decodeAudioData(bytes.buffer);
    });
    // Each one is awaited below. This is for those we no longer need.
    for (const sound of sounds) sound.catch(() => {});
    try {
      for (const sound of sounds) {
        const ready = await sound;
        if (run !== mine || ended) return;
        if (phase !== "speaking") {
          forget();
          enter("speaking");
        }
        await play(ready);
        if (run !== mine || ended) return;
      }
    } catch {
      if (run !== mine || ended) return;
      hooks.onProblem("noVoice");
    }
    listen();
  }

  async function answer(audio: Blob) {
    const mine = ++run;
    enter("thinking");
    hooks.onProblem(null);
    let text = "";
    try {
      text = await hooks.hear(audio);
    } catch {
      // Told below, the same as when there was nothing to hear.
    }
    if (run !== mine || ended) return;
    if (!text) {
      hooks.onProblem("notHeard");
      return listen();
    }
    const reply = await hooks.reply(text);
    if (run !== mine || ended) return;
    if (reply) void say(reply);
    else listen();
  }

  function take(samples: Float32Array) {
    if (ended) return;
    const level = loudness(samples);
    if (phase === "speaking") {
      output.getFloatTimeDomainData(heard);
      hooks.onLevel(Math.min(1, loudness(heard) * 5));
    } else {
      const live = !muted && (phase === "listening" || phase === "hearing");
      hooks.onLevel(live ? Math.min(1, level * 6) : 0);
    }
    if (muted || phase === "starting" || phase === "thinking") return;

    const seconds = samples.length / context.sampleRate;
    const over = phase === "speaking";
    // It takes a clear voice to interrupt, not an echo or a cough.
    const loud =
      level > (over ? Math.max(0.045, room * 6) : Math.max(0.012, room * 3));
    if (phase === "listening" && !loud)
      room += (level - room) * (level < room ? 0.3 : 0.03);

    frames.push(samples);
    kept += seconds;
    if (loud) {
      loudFor += seconds;
      quietFor = 0;
    } else {
      quietFor += seconds;
      if (!speaking && quietFor > 0.2) loudFor = 0;
    }

    if (!speaking) {
      // The moment before counts too, or the first word would be cut.
      while (kept > (over ? 0.9 : 0.6)) {
        kept -= frames.shift()!.length / context.sampleRate;
      }
      if (loudFor > (over ? 0.35 : 0.12)) {
        speaking = true;
        if (over) hush();
        enter("hearing");
      } else if (!over) {
        idleFor += seconds;
        if (idleFor > idleAfter) hooks.onIdle();
      }
    } else if (quietFor > pause || kept > longest) {
      const audio = toWav(frames, context.sampleRate);
      const enough = loudFor > 0.25;
      forget();
      if (enough) void answer(audio);
      else listen();
    }
  }

  const listener = new AudioWorkletNode(context, "listen", {
    numberOfOutputs: 0,
  });
  listener.port.onmessage = ({ data }: MessageEvent<Float32Array>) =>
    take(data);
  context.createMediaStreamSource(microphone).connect(listener);
  listen();

  return {
    say: (text) => {
      enter("thinking");
      void say(text);
    },
    mute: (next) => {
      muted = next;
      microphone.getTracks().forEach((track) => (track.enabled = !next));
      // What they said before muting is not sent.
      if (phase === "hearing" || phase === "listening") listen();
    },
    interrupt: () => {
      if (phase !== "speaking") return;
      hush();
      listen();
    },
    end: () => {
      if (ended) return;
      ended = true;
      hush();
      listener.port.onmessage = null;
      microphone.getTracks().forEach((track) => track.stop());
      void context.close();
    },
  };
}
