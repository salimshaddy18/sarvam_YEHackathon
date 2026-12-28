"use client";

import { Share2, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, buttonStyle } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useI18n } from "@/lib/i18n/client";

/** A button that makes a picture on this device, to save or to send to friends. */
export function PictureSheet({
  title,
  alt,
  text,
  icon: Icon = Share2,
  variant = "quiet",
  draw,
}: {
  title: string;
  /** What the picture shows. */
  alt: string;
  /** Goes with it when it is sent. */
  text: string;
  icon?: LucideIcon;
  variant?: "primary" | "quiet";
  draw: () => Promise<File>;
}) {
  const { messages } = useI18n();
  const t = messages.battle;
  const [open, setOpen] = useState(false);
  const [picture, setPicture] = useState<{ file: File; url: string }>();
  const [failed, setFailed] = useState(false);
  const url = picture?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const make = async () => {
    setOpen(true);
    setFailed(false);
    try {
      const file = await draw();
      setPicture({ file, url: URL.createObjectURL(file) });
    } catch {
      setFailed(true);
    }
  };

  const share = async () => {
    if (!picture) return;
    try {
      await navigator.share({ files: [picture.file], text: `${text} ${location.origin}/battle` });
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
      <Button type="button" variant={variant} onClick={make} className="mt-4 w-full gap-2">
        <Icon aria-hidden size={20} strokeWidth={1.5} />
        {title}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} closeLabel={messages.reader.closeSheet}>
        {/* A long picture starts at its top. */}
        <div className="mx-auto aspect-[4/5] w-full max-w-72 overflow-y-auto rounded-cover bg-line">
          {picture && (
            // Made on this device, so there is nothing for next/image to do.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture.url} alt={alt} className="rise w-full" />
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
