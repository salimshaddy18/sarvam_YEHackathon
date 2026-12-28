import "server-only";
import { books } from "../books/data";
import { languages, isLanguage, type Texts } from "../i18n/languages";
import { quizzes } from "./quizzes";
import type { QuizQuestion } from "./shared";


const factsAsked = 5;
const linesAsked = 3;

const shuffled = <T>(list: readonly T[]) =>
  list
    .map((item) => ({ item, at: Math.random() }))
    .toSorted((a, b) => a.at - b.at)
    .map(({ item }) => item);

/** A question with its right answer in a random place among three wrong ones. */
function question(kind: QuizQuestion["kind"], text: Texts, right: Texts, wrong: Texts[]) {
  const answer = Math.floor(Math.random() * 4);
  return { kind, text, options: wrong.toSpliced(answer, 0, right), answer };
}

type Prompt = (book: string) => Texts;
/** For the last round. Every one fits every book, and there is one for each player. */
const prompts: Prompt[] = [
  (book) => ({
    en: `Defend the villain of “${book}”.`,
    hi: `“${book}” के विलेन का बचाव करें।`,
    mr: `“${book}” मधल्या खलनायकाची बाजू घ्या.`,
    ta: `“${book}” கதையின் வில்லனுக்காக வாதாடுங்கள்.`,
  }),
  (book) => ({
    en: `You only read the cover of “${book}”. Convince us you finished it.`,
    hi: `आपने “${book}” का सिर्फ़ कवर देखा है। हमें यकीन दिलाएँ कि पूरी पढ़ी है।`,
    mr: `तुम्ही “${book}” चं फक्त कव्हर पाहिलंय. पूर्ण वाचलंय असं आम्हाला पटवा.`,
    ta: `“${book}” அட்டையை மட்டும்தான் பார்த்தீர்கள். முழுதும் படித்ததாக எங்களை நம்ப வையுங்கள்.`,
  }),
  (book) => ({
    en: `Tell us the ending of “${book}” as breaking news.`,
    hi: `“${book}” का अंत ब्रेकिंग न्यूज़ की तरह सुनाएँ।`,
    mr: `“${book}” चा शेवट ब्रेकिंग न्यूजसारखा सांगा.`,
    ta: `“${book}” முடிவை பிரேக்கிங் நியூஸ் போலச் சொல்லுங்கள்.`,
  }),
  (book) => ({
    en: `Pitch us a terrible part two of “${book}”.`,
    hi: `“${book}” का एक बेहद घटिया पार्ट 2 सोचकर सुनाएँ।`,
    mr: `“${book}” चा एकदम भंगार पार्ट 2 सुचवा.`,
    ta: `“${book}” கதைக்குப் படுமோசமான இரண்டாம் பாகம் ஒன்றைச் சொல்லுங்கள்.`,
  }),
  (book) => ({
    en: `You live inside “${book}”. Complain to the writer.`,
    hi: `आप “${book}” के अंदर रहते हैं। लेखक से अपनी शिकायत करें।`,
    mr: `तुम्ही “${book}” च्या गोष्टीत राहता. लेखकाकडे तक्रार करा.`,
    ta: `நீங்கள் “${book}” கதைக்குள் வாழ்கிறீர்கள். எழுத்தாளரிடம் புகார் சொல்லுங்கள்.`,
  }),
  (book) => ({
    en: `“${book}” is now a film with songs. Describe the best scene.`,
    hi: `“${book}” पर गानों वाली फ़िल्म बनी है। सबसे धाँसू सीन बताएँ।`,
    mr: `“${book}” वर गाण्यांचा सिनेमा आलाय. त्यातला सगळ्यात भारी सीन सांगा.`,
    ta: `“${book}” பாட்டுகளோடு படமாகிவிட்டது. சூப்பர் சீன் ஒன்றைச் சொல்லுங்கள்.`,
  }),
  (book) => ({
    en: `Explain “${book}” to your grandmother.`,
    hi: `अपनी दादी को “${book}” की कहानी समझाएँ।`,
    mr: `तुमच्या आजीला “${book}” ची गोष्ट समजावून सांगा.`,
    ta: `உங்கள் பாட்டிக்கு “${book}” கதையை விளக்குங்கள்.`,
  }),
  (book) => ({
    en: `Give “${book}” one star, and tell us why.`,
    hi: `“${book}” को सिर्फ़ एक स्टार दें और वजह बताएँ।`,
    mr: `“${book}” ला फक्त एक स्टार द्या आणि कारण सांगा.`,
    ta: `“${book}” புத்தகத்துக்கு ஒரே ஒரு ஸ்டார் கொடுத்து, ஏன் என்று சொல்லுங்கள்.`,
  }),
  (book) => ({
    en: `Everyone in “${book}” gets a phone. What goes wrong?`,
    hi: `“${book}” में सबके हाथ में फ़ोन आ गया। अब क्या गड़बड़ होगी?`,
    mr: `“${book}” मध्ये सगळ्यांना फोन मिळाला. आता काय गोंधळ होईल?`,
    ta: `“${book}” கதையில் எல்லோருக்கும் போன் கிடைத்துவிட்டது. என்ன குழப்பம் நடக்கும்?`,
  }),
  (book) => ({
    en: `Someone from “${book}” is moving in with you. Who, and why is it a bad idea?`,
    hi: `“${book}” से कोई आपके घर रहने आ रहा है। कौन, और इसमें मुसीबत क्या है?`,
    mr: `“${book}” मधलं कोणीतरी तुमच्या घरी राहायला येतंय. कोण, आणि त्यात डोकेदुखी काय?`,
    ta: `“${book}” கதையிலிருந்து ஒருவர் உங்கள் வீட்டில் தங்க வருகிறார். யார், அதில் என்ன தலைவலி?`,
  }),
];

/** One game: five questions about the story in its order, three lines, and the last round. */
export function makeQuiz(slug: string) {
  const quiz = quizzes[slug];
  const book = books.find((one) => one.slug === slug);
  if (!quiz || !book) return null;
  const { facts, cast, lines } = quiz;
  const picked = new Set(shuffled(facts).slice(0, factsAsked));
  return {
    questions: [
      ...facts
        .filter((fact) => picked.has(fact))
        .map(({ text, right, wrong }) => question("fact", text, right, shuffled(wrong))),
      ...shuffled(lines)
        .slice(0, linesAsked)
        .map(({ text, by }) =>
          question("line", text, cast[by], shuffled(cast.filter((_, i) => i !== by)).slice(0, 3)),
        ),
    ],
    final: [
      {
        kind: "read" as const,
        topics: shuffled(prompts)
          .slice(0, 8)
          .map(
            (prompt) =>
              Object.fromEntries(
                Object.keys(languages).filter(isLanguage).flatMap((one) => {
                  const words = prompt((book.text[one] ?? book.text.en).title)[one];
                  return words ? [[one, words]] : [];
                }),
              ) as Texts,
          ),
      },
    ],
  };
}
