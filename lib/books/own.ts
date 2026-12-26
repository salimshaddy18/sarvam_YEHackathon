import "server-only";
import { randomInt } from "node:crypto";
import { sentences } from "@/components/reading/speech";

export const newSlug = () =>
  `own-${Array.from({ length: 12 }, () => String.fromCharCode(97 + randomInt(26))).join("")}`;

/** The first words, for the page behind the cover. */
export function openingOf(paragraph: string) {
  let opening = "";
  for (const sentence of sentences(paragraph)) {
    if (opening && opening.length + sentence.length > 220) break;
    opening += sentence;
  }
  opening = opening.trim();
  return opening.length > 300 ? `${opening.slice(0, 299).trimEnd()}…` : opening;
}
