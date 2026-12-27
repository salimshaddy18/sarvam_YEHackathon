import { moods, isMood, type Mood } from "@/components/reading/voices";
import type { Language } from "@/lib/i18n/languages";

/** What kind of voice someone in a book has. */
export const voices = [
  "woman",
  "man",
  "girl",
  "boy",
  "old-woman",
  "old-man",
  "stern-woman",
  "dark-man",
] as const;
export type CharacterVoice = (typeof voices)[number];

export const tempos = ["slow", "normal", "quick"] as const;
export type Tempo = (typeof tempos)[number];

const paces: Record<Tempo, number> = { slow: 0.88, normal: 1, quick: 1.12 };

/** A Bulbul v4 voice. The pitch, from -0.5 to 0.5, makes it older or younger. */
type Speaker = [name: string, pitch?: number];

/**
 * The first two men in a book get two different voices, and so on. Tamil and
 * Marathi have few voices, so there the pitch tells people apart.
 */
const speakers: Record<CharacterVoice, Record<Language, Speaker[]>> = {
  woman: {
    en: [
      ["shalini_en_companion"],
      ["roopa_en_conversational"],
      ["sophia_en_conversational"],
      ["aparna_en_companion"],
    ],
    hi: [
      ["shalini_hi_companion"],
      ["kavya_hi_conversational"],
      ["suman_hi_companion"],
      ["roopa_hi_conversational"],
    ],
    mr: [
      ["rupali_mr_stories"],
      ["mrunal_mr_narration"],
      ["neha_mr_narration"],
      ["ishita_mr_conversational"],
    ],
    ta: [
      ["thenmozhi_ta_customer"],
      ["meenakshi_ta_narration"],
      ["nila_ta_customer"],
    ],
  },
  man: {
    en: [
      ["shubh_en_audiobook"],
      ["sarang_en_narration"],
      ["shubh_en_narration", 0.3],
      ["sarang_en_narration", 0.4],
    ],
    hi: [
      ["amit_hi_conversational"],
      ["rahul_hi_conversational"],
      ["kabir_hi_conversational"],
      ["manan_hi_conversational"],
      ["aditya_hi_conversational"],
    ],
    mr: [
      ["mukul_mr_stories"],
      ["nilesh_mr_conversation"],
      ["soham_mr_narration"],
    ],
    ta: [
      ["vijay_ta_narration"],
      ["ilango_ta_customer"],
      ["gokul_ta_narration"],
      ["arun_ta_customer"],
    ],
  },
  girl: {
    en: [["nupur_en_kids"], ["ishita_en_stories", 0.4]],
    hi: [["chhavi_hi_kids"], ["ritu_hi_kids"]],
    mr: [
      ["ishita_mr_conversational", 0.4],
      ["neha_mr_narration", 0.5],
    ],
    ta: [
      ["meenakshi_ta_narration", 0.5],
      ["nila_ta_customer", 0.5],
    ],
  },
  boy: {
    en: [["dev_en_conversational"], ["deven_en_conversation"]],
    hi: [
      ["mohit_hi_conversational", 0.4],
      ["manan_hi_conversational", 0.5],
    ],
    mr: [
      ["mukul_mr_stories", 0.5],
      ["nilesh_mr_conversation", 0.5],
    ],
    ta: [
      ["gokul_ta_narration", 0.5],
      ["ilango_ta_customer", 0.5],
    ],
  },
  "old-woman": {
    en: [
      ["chandrika_en_stories", -0.2],
      ["aparna_en_companion", -0.4],
    ],
    hi: [
      ["shilpa_hi_narration", -0.4],
      ["roopa_hi_companion", -0.4],
    ],
    mr: [
      ["ritu_mr_narration", -0.5],
      ["mrunal_mr_narration", -0.5],
    ],
    ta: [
      ["meenakshi_ta_narration", -0.5],
      ["thenmozhi_ta_customer", -0.5],
    ],
  },
  "old-man": {
    en: [
      ["girish_en_documentary"],
      ["shubh_en_narration_gentle"],
      ["girish_en_devotional"],
    ],
    hi: [
      ["anand_hi_documentary"],
      ["mahesh_hi_documentary"],
      ["girish_hi_devotional"],
    ],
    mr: [
      ["soham_mr_narration", -0.4],
      ["mukul_mr_stories", -0.5],
    ],
    ta: [["senthil_ta_documentary"], ["vijay_ta_narration", -0.4]],
  },
  "stern-woman": {
    en: [["simran_en_narration"], ["neha_en_latenight", -0.2]],
    hi: [["simran_hi_narration"], ["tanya_hi_narration", -0.2]],
    mr: [["neha_mr_narration", -0.3]],
    ta: [["nila_ta_customer", -0.4]],
  },
  "dark-man": {
    en: [["rustom_en_suspense"], ["varun_en_suspense"]],
    hi: [["mukul_hi_suspense"], ["ratan_hi_latenight"]],
    mr: [["nilesh_mr_conversation", -0.5]],
    ta: [["aravind_ta_suspense"], ["aravind_ta_ads"]],
  },
};

/**
 * Names the voice of everyone in a book, such as "man 1 slow". Saved lists from
 * before had no tempo.
 */
export function soundsOf(people: { voice: CharacterVoice; tempo?: Tempo }[]) {
  const met = new Map<CharacterVoice, number>();
  return people.map(({ voice, tempo = "normal" }) => {
    const turn = met.get(voice) ?? 0;
    met.set(voice, turn + 1);
    return `${voice} ${turn} ${tempo}`;
  });
}

export type Sound = {
  speaker: string;
  pace: number;
  temperature: number;
  pitch: number;
};

/** How to say it: the mood of a book, or one of `soundsOf`. Null if neither. */
export function soundOf(name: unknown, language: Language): Sound | null {
  if (isMood(name)) {
    const { pace, temperature, voices } = moods[name];
    return { speaker: voices[language], pace, temperature, pitch: 0 };
  }
  const [, kind, turn, tempo] =
    /^([a-z-]+) (\d) ([a-z]+)$/.exec(typeof name === "string" ? name : "") ??
    [];
  const voice = voices.find((one) => one === kind);
  const speed = tempos.find((one) => one === tempo);
  if (!voice || !speed) return null;
  const choices = speakers[voice][language];
  const [speaker, pitch = 0] = choices[Number(turn) % choices.length];
  // Once every voice is taken, the next ones are a little deeper.
  const again = Number(turn) >= choices.length ? 0.3 : 0;
  return {
    speaker,
    pace: paces[speed],
    // Livelier than reading a book aloud, as they are talking to someone.
    temperature: 0.8,
    pitch: Math.max(-0.5, pitch - again),
  };
}

const men =
  /^(?:shubh|rustom|girish|mukul|ratan|soham|vijay|aravind|gokul|senthil)_/;

/** Hindi and Marathi verbs must match the voice that the book speaks with. */
export const soundsLikeMan = (mood: Mood, language: Language) =>
  men.test(moods[mood].voices[language]);
