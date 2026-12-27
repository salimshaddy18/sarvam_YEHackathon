"use client";

import { Mic } from "lucide-react";
import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";

/** Louder than this is a voice, from 0 to 1. Raise it if rooms are noisy. */
const voiceLevel = 0.06;
/** This long a silence after a voice means they said it. */
const pause = 600;
/** In a loud room it is never silent, so listen in on them this often. */
const longest = 4000;

/** Grows with the voice, so people can see that they are heard. */
export function Listening({
  stream,
  onPause,
  talking,
  children,
}: {
  stream: MediaStream;
  /** Called each time they said something and went quiet. */
  onPause?: () => void;
  /** Set to true while they are saying something. */
  talking?: RefObject<boolean>;
  children: ReactNode;
}) {
  const ring = useRef<HTMLSpanElement>(null);
  const paused = useEffectEvent(() => onPause?.());

  useEffect(() => {
    const audio = new AudioContext();
    const meter = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(meter);
    const wave = new Uint8Array(meter.fftSize);
    let frame = 0;
    let began = 0;
    let heard = 0;
    const draw = () => {
      meter.getByteTimeDomainData(wave);
      const loud = Math.max(...wave) / 128 - 1;
      if (ring.current)
        ring.current.style.transform = `scale(${1 + Math.min(1, loud * 2) * 0.6})`;
      const now = performance.now();
      if (loud > voiceLevel) {
        began ||= now;
        heard = now;
      }
      if (began && (now - heard > pause || now - began > longest)) {
        began = 0;
        paused();
      }
      if (talking) talking.current = began > 0;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      audio.close();
      if (talking) talking.current = false;
    };
  }, [stream, talking]);

  return (
    <div className="mt-6 text-center">
      <span className="relative inline-grid size-24 place-items-center">
        <span ref={ring} aria-hidden className="absolute inset-3 rounded-full bg-highlight" />
        <span className="relative grid size-16 place-items-center rounded-full bg-accent text-on-accent">
          <Mic aria-hidden size={32} strokeWidth={1.5} />
        </span>
      </span>
      <p role="status" className="text-muted">
        {children}
      </p>
    </div>
  );
}
