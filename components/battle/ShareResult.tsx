"use client";

import { Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { Room } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import daylight from "./daylight.module.css";
import { EmoteArt } from "./Emote";
import { useOutcome } from "./Finale";
import { drawResult } from "./resultPicture";

/** A picture of how you did, to send to friends or post. */
export function ShareResult({ room }: { room: Room }) {
  const { language, messages } = useI18n();
  const t = messages.battle;
  const { mine, winners, beat } = useOutcome(room);
  const [open, setOpen] = useState(false);
  const [picture, setPicture] = useState<{ file: File; url: string }>();
  const [failed, setFailed] = useState(false);
  const art = useRef<HTMLSpanElement>(null);

  const me = room.players.find((player) => player.me);
  const url = picture?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  if (!me) return null;

  const game = t.games[room.game].name;
  const words = { game, points: me.score };
  const draw = mine && winners.length > 1;
  // In Topic Battle, the answer that earned the most. After a story, its review.
  const best = room.party?.rounds
    .flatMap((round) => round.says.filter((say) => say.by === me.id && say.text))
    .toSorted((a, b) => b.total - a.total)[0];

  const { title, review } = room.story ?? {};
  const quote = best?.text ?? review?.[language] ?? review?.en ?? "";

  const make = async () => {
    setOpen(true);
    setFailed(false);
    try {
      const file = await drawResult({
        art: art.current!.querySelector("svg")!,
        game,
        headline: draw ? t.draw : mine ? t.iWon : "",
        points: me.score,
        unit: t.points,
        badge: beat ? t.newBest : "",
        topic: best?.topic[language] ?? title?.[language] ?? title?.en ?? "",
        quote: quote.length > 180 ? `${quote.slice(0, 180).replace(/\s+\S*$/, "")}…` : quote,
        dare: t.dare,
        site: location.host,
      });
      setPicture({ file, url: URL.createObjectURL(file) });
    } catch {
      setFailed(true);
    }
  };

  const share = async () => {
    if (!picture) return;
    try {
      await navigator.share({
        files: [picture.file],
        text: `${fill(t.shareText, words)} ${location.origin}/battle`,
      });
    } catch (error) {
      // Closing the share menu is not a problem.
      if (error instanceof Error && error.name === "AbortError") return;
      setFailed(true);
    }
  };
  // Phones can hand the picture to another app. Most computers can only save it.
  const canShare = Boolean(picture && navigator.canShare?.({ files: [picture.file] }));

  return (
    <>
      <span ref={art} className={`${daylight.day} sr-only`}>
        <EmoteArt kind={mine || beat ? "trophy" : "mug"} />
      </span>
      <Button type="button" variant="quiet" onClick={make} className="mt-4 w-full gap-2">
        <Share2 aria-hidden size={20} strokeWidth={1.5} />
        {t.shareTitle}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.shareTitle}
        closeLabel={messages.reader.closeSheet}
      >
        <div className="mx-auto aspect-[4/5] w-full max-w-72 overflow-hidden rounded-cover bg-line">
          {picture && (
            // Made on this device, so there is nothing for next/image to do.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture.url} alt={fill(t.pictureOf, words)} className="rise size-full" />
          )}
        </div>
        <p role="alert" className="mt-2 text-center text-sm text-danger">
          {failed && t.pictureFailed}
        </p>
        {picture && (
          <div className="mt-2 grid gap-2">
            {canShare && (
              <Button type="button" onClick={share}>
                {t.shareButton}
              </Button>
            )}
            <a
              href={picture.url}
              download={picture.file.name}
              className={buttonStyle(canShare ? "quiet" : "primary")}
            >
              {t.savePicture}
            </a>
          </div>
        )}
      </Sheet>
    </>
  );
}
