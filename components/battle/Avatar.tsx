import { EmblemArt } from "@/components/card/CoverArt";
import { emblems } from "@/lib/card";
import { clothOf } from "./ClothBook";

/** A player's seal. Eight seats, eight emblems, so no two are the same. */
export function Avatar({ seat, small, big }: { seat: number; small?: boolean; big?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full ${small ? "size-8" : big ? "size-20 lg:size-24" : "size-10"} ${clothOf(seat)}`}
    >
      <EmblemArt
        emblem={emblems[seat % emblems.length]}
        className={`[stroke-width:5] ${small ? "size-5" : big ? "size-12 lg:size-14" : "size-6"}`}
      />
    </span>
  );
}
