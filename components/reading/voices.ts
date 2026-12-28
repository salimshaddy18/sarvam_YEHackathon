import type { Genre } from "@/lib/books/shared";
import type { Language } from "@/lib/i18n/languages";

/** How a book should sound when it is read aloud. */
export type BookMood =
  "calm" | "story" | "suspense" | "adventure" | "poetry" | "devotional";

/**
 * Reviews are people talking, so they get a warm voice of their own. The host of
 * a battle sounds like a sports commentator.
 */
export type Mood = BookMood | "warm" | "host";

const genreMoods: Record<Genre, BookMood> = {
  classics: "calm",
  mystery: "suspense",
  adventure: "adventure",
  scifi: "adventure",
  children: "story",
  india: "story",
  poetry: "poetry",
};

/** Books whose tone is not that of their first genre. */
const bookMoods: Record<string, BookMood> = {
  "christmas-carol": "story",
  "jungle-book": "story",
  "wuthering-heights": "suspense",
  "dorian-gray": "suspense",
  "war-of-the-worlds": "suspense",
  "invisible-man": "suspense",
  "hungry-stones": "suspense",
  "home-and-the-world": "calm",
  shakuntala: "poetry",
  ramayana: "devotional",
  gitanjali: "devotional",
};

export const moodOf = (book: { slug: string; genres: Genre[] }): BookMood =>
  bookMoods[book.slug] ?? genreMoods[book.genres[0]];

/**
 * Sarvam Bulbul v4 voices, with how fast and how expressively each mood is
 * read. Sarvam has no suspense or devotional voice in some languages, so those
 * use the nearest storyteller or narrator, slowed down.
 */
export const moods: Record<
  Mood,
  { pace: number; temperature: number; voices: Record<Language, string> }
> = {
  // Companion voices: soft and unhurried, like a friend telling you.
  warm: {
    pace: 0.92,
    temperature: 0.75,
    voices: {
      en: "aparna_en_companion",
      hi: "shalini_hi_companion",
      mr: "rupali_mr_stories",
      ta: "meenakshi_ta_narration",
      bn: "roopa_bn_conversational",
      te: "sravani_te_companion",
      gu: "pooja_gu_conversational",
      kn: "chaitra_kn_conversation",
      ml: "anagha_ml_companion",
      pa: "anand_pa_conversation",
    },
  },
  // As lively as Sarvam has: commentators and adverts.
  host: {
    pace: 1.15,
    temperature: 0.9,
    voices: {
      en: "ashwin_en_sports_energetic",
      hi: "ratan_hi_sports",
      mr: "mukul_mr_stories",
      ta: "aravind_ta_ads",
      bn: "arnab_bn_conversation",
      te: "harika_te_stories_dramatic",
      gu: "bhavik_gu_conversation",
      kn: "yashas_kn_sales",
      ml: "sreejith_ml_customer",
      pa: "jaspal_pa_banking",
    },
  },
  calm: {
    pace: 0.93,
    temperature: 0.7,
    voices: {
      en: "chandrika_en_stories",
      hi: "roopa_hi_narration",
      mr: "soham_mr_narration",
      ta: "vijay_ta_narration",
      bn: "arnab_bn_conversation",
      te: "lavanya_te_narration",
      gu: "pooja_gu_conversational",
      kn: "hamsa_kn_narration",
      ml: "midhun_ml_companion",
      pa: "harpreet_pa_narration",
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
      bn: "roopa_bn_conversational",
      te: "chiranjeevi_te_stories",
      gu: "pooja_gu_conversational",
      kn: "suchitra_kn_narration",
      ml: "anagha_ml_companion",
      pa: "anand_pa_conversation",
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
      bn: "bimal_bn_suspense",
      te: "venkat_te_narration",
      gu: "bhavik_gu_conversation",
      kn: "prajwal_kn_narration",
      ml: "midhun_ml_companion",
      pa: "harpreet_pa_narration",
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
      bn: "arnab_bn_conversation",
      te: "raviteja_te_narration",
      gu: "bhavik_gu_conversation",
      kn: "prajwal_kn_narration",
      ml: "sreejith_ml_customer",
      pa: "anand_pa_conversation",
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
      bn: "roopa_bn_conversational",
      te: "mounika_te_narration",
      gu: "pooja_gu_conversational",
      kn: "hamsa_kn_narration",
      ml: "nimisha_ml_companion",
      pa: "harpreet_pa_narration",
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
      bn: "arnab_bn_conversation",
      te: "venkat_te_narration",
      gu: "pooja_gu_conversational",
      kn: "suchitra_kn_narration",
      ml: "midhun_ml_companion",
      pa: "harpreet_pa_narration",
    },
  },
};

export const isMood = (value: unknown): value is Mood =>
  typeof value === "string" && Object.hasOwn(moods, value);
