/** Small things shared by the Sarvam features. */
export const sarvamLanguages = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  ta: "ta-IN",
  bn: "bn-IN",
  te: "te-IN",
  gu: "gu-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  pa: "pa-IN",
} as const;

export const sentences = (paragraph: string) =>
  Array.from(
    new Intl.Segmenter("en", { granularity: "sentence" }).segment(paragraph),
    (part) => part.segment,
  ).filter((part) => part.trim());

/** Cuts long text at sentence ends, or at spaces, so Sarvam accepts it. */
export function chunks(text: string, limit: number) {
  const out: string[] = [];
  let now = "";
  const words = sentences(text).flatMap((sentence) =>
    sentence.length > limit ? sentence.split(/(?<=\s)/) : [sentence],
  );
  for (const piece of words) {
    if (now && now.length + piece.length > limit) {
      out.push(now.trim());
      now = "";
    }
    now += piece;
  }
  if (now.trim()) out.push(now.trim());
  return out;
}
