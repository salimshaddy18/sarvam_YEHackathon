import { EmblemArt } from "@/components/card/CoverArt";
import { emblems } from "@/lib/card";
import { clothOf } from "./ClothBook";

/** A player's seal. Eight seats, eight emblems, so no two are the same. */
export function Avatar({ seat, small }: { seat: number; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full ${small ? "size-8" : "size-10"} ${clothOf(seat)}`}
    >
      <EmblemArt
        emblem={emblems[seat % emblems.length]}
        className={`[stroke-width:5] ${small ? "size-5" : "size-6"}`}
      />
    </span>
  );
}
