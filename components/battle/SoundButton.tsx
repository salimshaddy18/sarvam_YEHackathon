"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useMuted } from "./sound";

/** `inline` leaves its place to whatever holds it. */
export function SoundButton({ inline = false }: { inline?: boolean }) {
  const t = useI18n().messages.battle;
  const [off, toggle] = useMuted();
  const Icon = off ? VolumeX : Volume2;
  return (
    <button
      type="button"
      aria-label={t.sound}
      aria-pressed={!off}
      onClick={toggle}
      className={`${inline ? "" : "absolute -top-3 right-0 z-10"} grid size-11 cursor-pointer place-items-center rounded-control text-muted transition-transform duration-(--fast) ease-glide hover:text-ink active:scale-[0.98]`}
    >
      <Icon aria-hidden size={20} strokeWidth={1.5} />
    </button>
  );
}
