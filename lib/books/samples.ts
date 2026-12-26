import "server-only";
import { toCard, type Card } from "@/lib/card";
import type { Language } from "@/lib/i18n/languages";

// Made-up readers, so the app does not look empty while it is new. Every screen
// marks them as samples. They live only here, never in the database.

/** Turn this off once enough real people write reviews. */
const showSamples = true;

type SampleReview = {
  book: string;
  rating: number;
  text: string;
  /** The day it was written. */
  at: string;
};

export type SampleReader = {
  id: string;
  name: string;
  /** The language they write in. */
  language: Language;
  card: Card;
  reviews: SampleReview[];
};

const readers: SampleReader[] = [
  {
    id: "sample-meera",
    name: "Meera Pillai",
    language: "en",
    card: toCard({
      name: "Meera Pillai",
      genres: ["classics", "india"],
      quirks: ["haunting", "corner", "one", "patient"],
      belovedBook: "Jane Eyre",
      motto: "Just one more chapter, I said, at 2 a.m.",
      emblem: "moon",
      frame: "arch",
      ink: "green",
      moment: "night",
      made: true,
    }),
    reviews: [
      {
        book: "jane-eyre",
        rating: 5,
        text: "Third time reading this and I still hold my breath in the red room. Jane has no money, no family and no looks, and she never once lets anyone talk down to her. I needed that at 19 and I need it now.",
        at: "2026-12-25",
      },
      {
        book: "pride-and-prejudice",
        rating: 5,
        text: "I expected something stiff and old. It is so funny! Mr Collins’s proposal had me laughing out loud on the bus. Also, my mother is Mrs Bennet and I will not be taking questions.",
        at: "2026-12-24",
      },
      {
        book: "wuthering-heights",
        rating: 3,
        text: "Everyone in this book needs to go for a walk and calm down. The writing is stunning and the moors feel real, but I could not like a single person in it. Keep a family tree nearby, half of them share names.",
        at: "2026-12-22",
      },
      {
        book: "emma",
        rating: 4,
        text: "Slow start, honestly. I nearly gave up around chapter 10. Then the picnic at Box Hill happened and I had to put the book down and stare at the wall. One careless joke and you feel it with her.",
        at: "2026-12-26",
      },
      {
        book: "great-expectations",
        rating: 4,
        text: "Pip made me cringe because I have been Pip. Being embarrassed of the people who love you most… Joe deserved better. A bit long in the middle, but Miss Havisham in that rotting dress is worth every page.",
        at: "2026-12-26",
      },
      {
        book: "dorian-gray",
        rating: 4,
        text: "Lord Henry has a clever line for everything and I agreed with him far too often, which I think is the point. There is one chapter that is just a list of jewels and perfumes. Skim it. The ending is perfect.",
        at: "2026-12-21",
      },
    ],
  },
  {
    id: "sample-kabir",
    name: "Kabir Sheikh",
    language: "hi",
    card: toCard({
      name: "Kabir Sheikh",
      genres: ["mystery", "scifi"],
      quirks: ["haunting", "bookmark", "many", "patient"],
      belovedBook: "The Hound of the Baskervilles",
      motto: "क़ातिल कौन है, मत बताना!",
      emblem: "key",
      frame: "lines",
      ink: "black",
      moment: "night",
      made: true,
    }),
    reviews: [
      {
        book: "hound-of-the-baskervilles",
        rating: 5,
        text: "रात को अकेले मत पढ़ना। मैंने यही ग़लती की और फिर बाहर कुत्ता भौंका तो जान निकल गई। वॉटसन को इस बार अकेले काम करते देखना मज़ेदार था।",
        at: "2026-12-26",
      },
      {
        book: "sherlock-holmes",
        rating: 5,
        text: "एक कहानी चाय के साथ, बस यही रूटीन बन गया है। “द स्पेकल्ड बैंड” सबसे अच्छी लगी। दो-तीन केस मैंने होम्स से पहले सुलझा लिए, बाक़ी में बुरी तरह हारा।",
        at: "2026-12-23",
      },
      {
        book: "dracula",
        rating: 4,
        text: "शुरू के चार चैप्टर, जहाँ जोनाथन किले में फँसा है, कमाल के हैं। डर धीरे-धीरे चढ़ता है। बीच में चिट्ठियाँ थोड़ी लंबी खिंच जाती हैं, इसलिए एक स्टार कम।",
        at: "2026-12-22",
      },
      {
        book: "jekyll-and-hyde",
        rating: 5,
        text: "छोटी सी किताब है, एक शाम में ख़त्म। मुझे राज़ पहले से पता था, फिर भी आख़िरी चिट्ठी पढ़कर बेचैनी हुई। हम सब में थोड़ा-थोड़ा हाइड है।",
        at: "2026-12-26",
      },
      {
        book: "invisible-man",
        rating: 3,
        text: "आइडिया ज़बरदस्त है, पर ग्रिफ़िन इतना चिड़चिड़ा है कि उससे हमदर्दी नहीं होती। गाँव वालों वाले सीन पर हँसी आई। एक बार पढ़ने लायक़।",
        at: "2026-12-26",
      },
      {
        book: "frankenstein",
        rating: 4,
        text: "फ़िल्मों ने तो पूरी कहानी ही बदल दी है! असली किताब में सबसे ज़्यादा तरस उसी पर आता है जिसे सब राक्षस कहते हैं। उसकी अपनी कहानी वाला हिस्सा सबसे अच्छा है।",
        at: "2026-12-20",
      },
      {
        book: "hungry-stones",
        rating: 5,
        text: "“काबुलीवाला” इसी में है। बचपन में स्कूल में पढ़ी थी, अब पढ़ी तो आँखें भर आईं। पहली कहानी थोड़ी डरावनी है, अच्छे वाली डरावनी।",
        at: "2026-12-24",
      },
    ],
  },
  {
    id: "sample-sayali",
    name: "Sayali Patil",
    language: "mr",
    card: toCard({
      name: "Sayali Patil",
      genres: ["children", "classics"],
      quirks: ["happy", "bookmark", "many", "peek"],
      belovedBook: "श्यामची आई",
      motto: "चहा, खिडकी आणि एक पुस्तक. बस.",
      emblem: "boat",
      frame: "corners",
      ink: "sepia",
      moment: "morning",
      made: true,
    }),
    reviews: [
      {
        book: "anne-of-green-gables",
        rating: 5,
        text: "अ‍ॅन इतकी बोलते की सुरुवातीला डोकं दुखतं, आणि शेवटी तिच्याशिवाय करमत नाही! मॅथ्यू माझा सर्वांत आवडता. शेवटच्या काही पानांना रुमाल जवळ ठेवा.",
        at: "2026-12-25",
      },
      {
        book: "secret-garden",
        rating: 5,
        text: "माझ्या मुलीला रोज रात्री एक प्रकरण वाचून दाखवते. आता तिला बाल्कनीत स्वतःची ‘गुपित बाग’ हवी आहे. दोन कुंड्या आणल्या आहेत.",
        at: "2026-12-24",
      },
      {
        book: "alice-in-wonderland",
        rating: 4,
        text: "लहानपणी फक्त गंमत वाटली होती. मोठेपणी वाचल्यावर कळलं, ऑफिसमधल्या मीटिंग्ज अगदी अशाच असतात.",
        at: "2026-12-21",
      },
      {
        book: "looking-glass",
        rating: 3,
        text: "पहिल्या पुस्तकाइतकं आवडलं नाही. बुद्धिबळाचं सगळं समजलं नाही, पण हम्प्टी डम्प्टीचं प्रकरण मस्त आहे.",
        at: "2026-12-26",
      },
      {
        book: "christmas-carol",
        rating: 5,
        text: "दर डिसेंबरला वाचते. दोन-तीन तासांत होतं. स्क्रूज बदलतो तेव्हा दरवर्षी तितकंच छान वाटतं.",
        at: "2026-12-25",
      },
      {
        book: "jungle-book",
        rating: 4,
        text: "मोगलीच्या गोष्टी तर आहेतच, पण मला ‘रिक्की-टिक्की-टावी’ जास्त आवडली. कार्टूनपेक्षा पुस्तक बरंच गंभीर आहे, मुलांना आधी सांगून ठेवा.",
        at: "2026-12-23",
      },
      {
        book: "wizard-of-oz",
        rating: 4,
        text: "सोपी इंग्रजी आणि छोटी प्रकरणं. ज्यांना इंग्रजी पुस्तक वाचायची सुरुवात करायची आहे त्यांनी इथून करा.",
        at: "2026-12-20",
      },
    ],
  },
  {
    id: "sample-ezhil",
    name: "Ezhil Arasan",
    language: "ta",
    card: toCard({
      name: "Ezhil Arasan",
      genres: ["poetry", "india"],
      quirks: ["haunting", "bookmark", "one", "patient"],
      belovedBook: "பொன்னியின் செல்வன்",
      motto: "மெதுவாகப் படி, நீண்ட நாள் நினைவிருக்கும்.",
      emblem: "lotus",
      frame: "arch",
      ink: "sepia",
      moment: "quiet",
      made: true,
    }),
    reviews: [
      {
        book: "gitanjali",
        rating: 5,
        text: "ஒரு நாளைக்கு ஒரு பாடல் மட்டும் படிக்கிறேன். அவசரமாகப் படித்தால் ஒன்றும் பிடிபடாது. 35ஆவது பாடலை எழுதி மேசைக்கு மேலே ஒட்டி வைத்திருக்கிறேன்.",
        at: "2026-12-25",
      },
      {
        book: "the-prophet",
        rating: 4,
        text: "குழந்தைகளைப் பற்றிய பகுதியை என் அப்பாவுக்கு அனுப்பினேன். பதில் வரவில்லை, ஆனால் மறுநாள் போன் செய்தார். சில இடங்களில் அறிவுரை அதிகம்.",
        at: "2026-12-23",
      },
      {
        book: "ramayana",
        rating: 4,
        text: "தெரிந்த கதைதான், ஆனால் ஆங்கிலச் செய்யுளில் படிப்பது புது அனுபவம். பழைய மொழிநடை, பழக கொஞ்ச நேரம் ஆகும். கம்பனோடு ஒப்பிட்டுக்கொண்டே படித்தேன்.",
        at: "2026-12-22",
      },
      {
        book: "shakuntala",
        rating: 4,
        text: "மோதிரம் தொலைந்த காட்சியில் கோபமே வந்துவிட்டது. நாடகம் என்பதால் சத்தமாகப் படித்துப் பாருங்கள், இன்னும் அழகாக இருக்கும்.",
        at: "2026-12-21",
      },
      {
        book: "home-and-the-world",
        rating: 5,
        text: "மூன்று பேர், மூன்று பார்வைகள், யாரும் முழுக்க சரியில்லை. நூறு ஆண்டுகளுக்கு முன் எழுதியது இன்றைய செய்தி போல இருக்கிறது.",
        at: "2026-12-24",
      },
      {
        book: "hungry-stones",
        rating: 4,
        text: "எல்லாக் கதைகளும் ஒரே தரம் இல்லை. ஆனால் தலைப்புக் கதையும் காபூலிவாலாவும் போதும், புத்தகத்தைத் திறக்க.",
        at: "2026-12-20",
      },
    ],
  },
  {
    id: "sample-rohan",
    name: "Rohan D’Souza",
    language: "en",
    card: toCard({
      name: "Rohan D’Souza",
      genres: ["adventure", "scifi", "mystery"],
      quirks: ["happy", "corner", "many", "peek"],
      belovedBook: "Around the World in Eighty Days",
      motto: "Read mostly on the 8:14 local.",
      emblem: "hills",
      frame: "lines",
      ink: "green",
      moment: "travel",
      made: true,
    }),
    reviews: [
      {
        book: "around-the-world",
        rating: 5,
        text: "Finished it in four train rides. Short chapters, always moving, and the India part has an elephant chase. Passepartout is the real hero. If you haven’t read in years, start here.",
        at: "2026-12-26",
      },
      {
        book: "moby-dick",
        rating: 2,
        text: "I tried, I really did. The first 20 chapters are great and weirdly funny. Then it becomes a whale encyclopedia. Stopped at 60%. Might come back when I retire.",
        at: "2026-12-22",
      },
      {
        book: "treasure-island",
        rating: 4,
        text: "The apple barrel scene!! Long John Silver is so likeable you forget he’s the bad guy. Some sailor words went over my head but it never slows down.",
        at: "2026-12-23",
      },
      {
        book: "time-machine",
        rating: 5,
        text: "Read it in one evening and it has been in my head for a week. The last trip, to the beach at the end of the world… wow. Hard to believe this is from 1895.",
        at: "2026-12-24",
      },
      {
        book: "war-of-the-worlds",
        rating: 4,
        text: "Felt like watching live news of an invasion. No superhero, just a scared man trying to get home. The bit in the ruined house is properly tense.",
        at: "2026-12-21",
      },
      {
        book: "twenty-thousand-leagues",
        rating: 3,
        text: "Nemo is fascinating and the submarine is the coolest place in any old book. But Verne lists every single fish he can think of. I skipped a lot of fish.",
        at: "2026-12-20",
      },
      {
        book: "tale-of-two-cities",
        rating: 5,
        text: "Took me two attempts because the beginning is confusing. Push through. By the last 50 pages I missed my stop. That final line lives up to the hype.",
        at: "2026-12-26",
      },
      {
        book: "pride-and-prejudice",
        rating: 4,
        text: "My sister made me read it. Fine, she was right. Not my usual thing but the arguments are better than most action scenes. Don’t tell her.",
        at: "2026-12-25",
      },
      {
        book: "sherlock-holmes",
        rating: 4,
        text: "Perfect commute book, one case per ride. Holmes does pull some clues out of nowhere, which is a little unfair. The Red-Headed League is my favourite.",
        at: "2026-12-22",
      },
    ],
  },
];

export const sampleReaders = showSamples ? readers : [];

/** Their reviews of these books, the newest first. */
export const getSampleReviews = (slugs: string[]) =>
  sampleReaders
    .flatMap(({ id, name, language, reviews }) =>
      reviews
        .filter((review) => slugs.includes(review.book))
        .map((review) => ({
          ...review,
          by: { id, name },
          sample: true,
          language,
        })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
