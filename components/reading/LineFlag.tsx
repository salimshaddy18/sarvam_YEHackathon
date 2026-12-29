"use client";

import { MessageSquare, Mic } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { flagSize, type Flag } from "./flags";

/**
 * A sign in the margin: someone left a voice note or a comment on this line. It
 * takes no room from the text, and turns with the page.
 */
export function LineFlag({
  flag,
  here,
  onOpen,
}: {
  flag: Flag;
  /** On the screen they are looking at. */
  here: boolean;
  onOpen: (keys: string[]) => void;
}) {
  const t = useI18n().messages.marks;
  const label = flag.spoken ? t.hearVoiceNotes : t.seeComments;
  const Icon = flag.spoken ? Mic : MessageSquare;
  return (
    <button
      type="button"
      data-flag={flag.screen}
      data-left={flag.left}
      inert={!here}
      aria-label={label}
      title={label}
      // Not a tap on the page, which would turn it.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={() => onOpen(flag.keys)}
      style={{
        top: flag.top,
        left: `calc(${flag.screen * 100}% + ${flag.left}px)`,
        width: flagSize,
        height: flagSize,
      }}
      className="absolute flex cursor-pointer items-center rounded-control pl-[3px] text-accent transition-transform duration-(--fast) ease-glide active:scale-[0.98] lg:justify-center lg:pl-0"
    >
      <Icon aria-hidden size={18} strokeWidth={1.5} />
    </button>
  );
}
