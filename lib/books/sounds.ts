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
 * The first two men in a book get two different voices, and so on. Languages
 * with few voices use the pitch to tell people apart. Punjabi has no woman's
 * voice at Sarvam yet, so a man's is raised there.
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
    bn: [["roopa_bn_conversational"], ["roopa_bn_conversational", -0.25]],
    te: [
      ["sravani_te_companion"],
      ["kavitha_te_conversation"],
      ["lavanya_te_narration"],
      ["mounika_te_narration"],
    ],
    gu: [["pooja_gu_conversational"], ["pooja_gu_customer"]],
    kn: [
      ["chaitra_kn_conversation"],
      ["suchitra_kn_narration"],
      ["hamsa_kn_narration"],
    ],
    ml: [["anagha_ml_companion"], ["nimisha_ml_companion"]],
    pa: [
      ["jaspal_pa_banking", 0.4],
      ["anand_pa_conversation", 0.5],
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
    bn: [["arnab_bn_conversation"], ["bimal_bn_suspense", 0.3]],
    te: [
      ["charan_te_companion"],
      ["raviteja_te_narration"],
      ["tarun_te_narration"],
      ["chiranjeevi_te_stories"],
    ],
    gu: [["bhavik_gu_conversation"], ["bhavik_gu_conversation", 0.3]],
    kn: [
      ["chetan_kn_conversation"],
      ["prajwal_kn_narration"],
      ["yashas_kn_sales"],
    ],
    ml: [["midhun_ml_companion"], ["sreejith_ml_customer"]],
    pa: [["anand_pa_conversation"], ["harpreet_pa_narration"]],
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
    bn: [["roopa_bn_conversational", 0.4]],
    te: [
      ["mounika_te_narration", 0.4],
      ["sravani_te_companion", 0.4],
    ],
    gu: [["pooja_gu_customer", 0.4]],
    kn: [
      ["chaitra_kn_narration", 0.4],
      ["suchitra_kn_narration", 0.5],
    ],
    ml: [["anagha_ml_companion", 0.4]],
    pa: [["jaspal_pa_banking", 0.5]],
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
    bn: [["arnab_bn_conversation", 0.5]],
    te: [
      ["tarun_te_narration", 0.4],
      ["charan_te_companion", 0.5],
    ],
    gu: [["bhavik_gu_conversation", 0.5]],
    kn: [
      ["yashas_kn_sales", 0.4],
      ["chetan_kn_conversation", 0.5],
    ],
    ml: [["sreejith_ml_customer", 0.4]],
    pa: [["anand_pa_conversation", 0.4]],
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
    bn: [["roopa_bn_conversational", -0.5]],
    te: [
      ["lavanya_te_narration", -0.5],
      ["kavitha_te_narration", -0.5],
    ],
    gu: [["pooja_gu_conversational", -0.5]],
    kn: [
      ["hamsa_kn_narration", -0.5],
      ["suchitra_kn_narration", -0.5],
    ],
    ml: [
      ["nimisha_ml_companion", -0.4],
      ["anagha_ml_companion", -0.5],
    ],
    pa: [["jaspal_pa_banking", 0.1]],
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
    bn: [
      ["bimal_bn_suspense", -0.2],
      ["arnab_bn_conversation", -0.4],
    ],
    te: [
      ["chiranjeevi_te_stories", -0.3],
      ["venkat_te_narration", -0.4],
    ],
    gu: [["bhavik_gu_conversation", -0.4]],
    kn: [
      ["prajwal_kn_narration", -0.4],
      ["chetan_kn_conversation", -0.5],
    ],
    ml: [["midhun_ml_companion", -0.4]],
    pa: [["harpreet_pa_narration", -0.2]],
  },
  "stern-woman": {
    en: [["simran_en_narration"], ["neha_en_latenight", -0.2]],
    hi: [["simran_hi_narration"], ["tanya_hi_narration", -0.2]],
    mr: [["neha_mr_narration", -0.3]],
    ta: [["nila_ta_customer", -0.4]],
    bn: [["roopa_bn_conversational", -0.35]],
    te: [["harika_te_stories_dramatic", -0.2]],
    gu: [["pooja_gu_conversational", -0.3]],
    kn: [["chaitra_kn_narration", -0.3]],
    ml: [["nimisha_ml_companion", -0.2]],
    pa: [["jaspal_pa_banking", 0.25]],
  },
  "dark-man": {
    en: [["rustom_en_suspense"], ["varun_en_suspense"]],
    hi: [["mukul_hi_suspense"], ["ratan_hi_latenight"]],
    mr: [["nilesh_mr_conversation", -0.5]],
    ta: [["aravind_ta_suspense"], ["aravind_ta_ads"]],
    bn: [["bimal_bn_suspense"]],
    te: [["venkat_te_narration", -0.2]],
    gu: [["bhavik_gu_conversation", -0.5]],
    kn: [["prajwal_kn_narration", -0.2]],
    ml: [["midhun_ml_companion", -0.3]],
    pa: [["harpreet_pa_narration", -0.3]],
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
  /^(?:shubh|rustom|girish|mukul|ratan|soham|vijay|aravind|gokul|senthil|arnab|bimal|charan|chiranjeevi|raviteja|venkat|bhavik|prajwal|yashas|midhun|sreejith|anand|harpreet|jaspal)_/;

/** In Hindi, Marathi, Gujarati and Punjabi, verbs must match the voice that the book speaks with. */
export const soundsLikeMan = (mood: Mood, language: Language) =>
  men.test(moods[mood].voices[language]);
