import type { Language } from "@/lib/i18n/languages";

/** How a book should sound when it is read aloud. */
export type Mood =
  "calm" | "story" | "suspense" | "adventure" | "poetry" | "devotional";

/** Chosen book by book, as genre alone misses the tone. The rest are calm. */
const bookMoods: Record<string, Mood> = {
  "christmas-carol": "story",
  "alice-in-wonderland": "story",
  "wizard-of-oz": "story",
  "anne-of-green-gables": "story",
  "secret-garden": "story",
  "jungle-book": "story",
  "looking-glass": "story",
  "wuthering-heights": "suspense",
  "dorian-gray": "suspense",
  "sherlock-holmes": "suspense",
  dracula: "suspense",
  frankenstein: "suspense",
  "war-of-the-worlds": "suspense",
  "hungry-stones": "suspense",
  "hound-of-the-baskervilles": "suspense",
  "jekyll-and-hyde": "suspense",
  "invisible-man": "suspense",
  "moby-dick": "adventure",
  "treasure-island": "adventure",
  "twenty-thousand-leagues": "adventure",
  "time-machine": "adventure",
  "around-the-world": "adventure",
  shakuntala: "poetry",
  "the-prophet": "poetry",
  ramayana: "devotional",
  gitanjali: "devotional",
};

export const moodOf = (slug: string): Mood => bookMoods[slug] ?? "calm";

/**
 * Sarvam Bulbul v4 voices, with how fast and how expressively each mood is
 * read. Sarvam has no suspense or devotional voice in some languages, so those
 * use the nearest storyteller or narrator, slowed down.
 */
export const moods: Record<
  Mood,
  { pace: number; temperature: number; voices: Record<Language, string> }
> = {
  calm: {
    pace: 0.95,
    temperature: 0.6,
    voices: {
      en: "shubh_en_narration",
      hi: "simran_hi_narration",
      mr: "soham_mr_narration",
      ta: "vijay_ta_narration",
    },
  },
  story: {
    pace: 1,
    temperature: 0.75,
    voices: {
      en: "ishita_en_stories",
      hi: "shubh_hi_stories_mixed",
      mr: "rupali_mr_stories",
      ta: "meenakshi_ta_narration",
    },
  },
  suspense: {
    pace: 0.9,
    temperature: 0.75,
    voices: {
      en: "rustom_en_suspense",
      hi: "mukul_hi_suspense",
      mr: "neha_mr_narration",
      ta: "aravind_ta_suspense",
    },
  },
  adventure: {
    pace: 1.05,
    temperature: 0.75,
    voices: {
      en: "shubh_en_audiobook",
      hi: "shubh_hi_stories_dramatic",
      mr: "mukul_mr_stories",
      ta: "gokul_ta_narration",
    },
  },
  poetry: {
    pace: 0.85,
    temperature: 0.6,
    voices: {
      en: "shubh_en_narration_gentle",
      hi: "roopa_hi_narration",
      mr: "mrunal_mr_narration",
      ta: "meenakshi_ta_narration",
    },
  },
  devotional: {
    pace: 0.88,
    temperature: 0.6,
    voices: {
      en: "girish_en_devotional",
      hi: "ratan_hi_devotional",
      mr: "ritu_mr_narration",
      ta: "senthil_ta_documentary",
    },
  },
};
