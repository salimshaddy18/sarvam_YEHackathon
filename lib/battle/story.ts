import type { Texts } from "../i18n/languages";

const say = (en: string, hi: string, mr: string, ta: string): Texts => ({ en, hi, mr, ta });

/** The first line of a story. It stops right where it gets strange. The words
 * after it could well turn up in that story, so they are hard to notice. */
const openings: [Texts, string][] = [
  [
    say(
      "The wedding was perfect, until the horse started talking.",
      "शादी में सब कुछ बढ़िया चल रहा था, तभी घोड़ा बोल पड़ा।",
      "लग्नात सगळं छान चाललं होतं, तेवढ्यात घोडा बोलायला लागला.",
      "கல்யாணம் நன்றாகத்தான் நடந்துகொண்டிருந்தது, குதிரை பேச ஆரம்பிக்கும் வரை.",
    ),
    "ring drum turban camera mirror sweets samosa moustache jalebi umbrella lipstick elephant",
  ],
  [
    say(
      "At midnight, the library opened its own door and walked out.",
      "रात के बारह बजे लाइब्रेरी ने खुद अपना दरवाज़ा खोला और बाहर निकल गई।",
      "रात्री बारा वाजता लायब्ररीने स्वतःच दार उघडलं आणि ती बाहेर निघाली.",
      "நள்ளிரவில் நூலகம் தானே கதவைத் திறந்து வெளியே நடந்து போனது.",
    ),
    "librarian bookmark candle ladder torch owl glasses slippers bicycle shadow key scooter",
  ],
  [
    say(
      "Grandma's phone rang, and the call was from the moon.",
      "दादी का फ़ोन बजा, और कॉल सीधे चाँद से थी।",
      "आजीचा फोन वाजला, आणि कॉल थेट चंद्रावरून होता.",
      "பாட்டியின் போன் அடித்தது. அழைப்பு நிலாவிலிருந்து வந்திருந்தது.",
    ),
    "glasses rocket sweater telescope pickle blanket coconut umbrella spoon pillow slippers biscuit",
  ],
  [
    say(
      "The new teacher had one strict rule: never look under my desk.",
      "नए टीचर का एक ही सख्त नियम था: मेरी मेज़ के नीचे कभी मत देखना।",
      "नव्या सरांचा एकच कडक नियम होता: माझ्या टेबलाखाली कधीच बघायचं नाही.",
      "புது ஆசிரியருக்கு ஒரே ஒரு கண்டிப்பான விதி: என் மேசைக்குக் கீழே பார்க்கவே கூடாது.",
    ),
    "chalk homework frog glasses umbrella whistle biscuit bicycle moustache shadow key socks",
  ],
  [
    say(
      "The train stopped at a station that is not on any map.",
      "ट्रेन एक ऐसे स्टेशन पर रुकी, जो किसी नक्शे में है ही नहीं।",
      "ट्रेन अशा स्टेशनवर थांबली, जे कोणत्याच नकाशात नाही.",
      "எந்த வரைபடத்திலும் இல்லாத ஒரு ஸ்டேஷனில் ரயில் நின்றது.",
    ),
    "ticket suitcase whistle umbrella blanket newspaper torch biscuit pickle conductor shadow coin",
  ],
  [
    say(
      "Everyone in the village woke up with the same dream, except one boy.",
      "गाँव में सबने एक ही सपना देखा, बस एक लड़के को छोड़कर।",
      "गावात सगळ्यांना एकच स्वप्न पडलं, फक्त एका मुलाला सोडून.",
      "ஊரில் எல்லோருக்கும் ஒரே கனவு வந்தது, ஒரு பையனைத் தவிர.",
    ),
    "rooster alarm pillow blanket elephant bicycle coconut mosquito camel pyjamas monkey bucket",
  ],
  [
    say(
      "The king lost his crown on the bus.",
      "राजा का मुकुट बस में छूट गया।",
      "राजाचा मुकुट बसमध्ये राहिला.",
      "ராஜா தன் கிரீடத்தைப் பஸ்ஸில் தொலைத்துவிட்டார்.",
    ),
    "ticket conductor throne sword moustache umbrella elephant coin driver turban parrot newspaper",
  ],
  [
    say(
      "Our cook found a treasure map inside the dough.",
      "हमारे रसोइए को आटे के अंदर खज़ाने का नक्शा मिला।",
      "आमच्या आचाऱ्याला पिठाच्या गोळ्यात खजिन्याचा नकाशा सापडला.",
      "எங்கள் சமையல்காரருக்கு மாவுக்குள் ஒரு புதையல் வரைபடம் கிடைத்தது.",
    ),
    "chilli spoon ladder coin onion bucket potato torch jalebi key parrot sweets",
  ],
  [
    say(
      "The ghost on the third floor was tired of being ignored.",
      "तीसरी मंज़िल का भूत परेशान था, क्योंकि कोई उस पर ध्यान ही नहीं देता था।",
      "तिसऱ्या मजल्यावरचं भूत वैतागलं होतं, कारण त्याच्याकडे कोणी लक्षच देत नव्हतं.",
      "மூன்றாவது மாடிப் பேய்க்கு ஒரே வருத்தம். யாரும் அதைக் கண்டுகொள்வதே இல்லை.",
    ),
    "mirror candle shadow ladder key mosquito slippers sofa torch pillow lipstick owl",
  ],
  [
    say(
      "The last page of the book was missing, and the detective was furious.",
      "किताब का आखिरी पन्ना गायब था, और जासूस गुस्से से लाल था।",
      "पुस्तकाचं शेवटचं पान गायब होतं, आणि गुप्तहेर भयंकर चिडला होता.",
      "புத்தகத்தின் கடைசிப் பக்கம் காணோம். துப்பறிவாளருக்குப் பயங்கரக் கோபம்.",
    ),
    "glasses gloves torch newspaper key moustache umbrella shadow camera bookmark scissors biscuit",
  ],
];

/** What suddenly happens halfway. Each one fits any story. */
const twists: Texts[] = [
  say(
    "Suddenly, it started raining books.",
    "अचानक आसमान से किताबों की बारिश होने लगी।",
    "अचानक आकाशातून पुस्तकांचा पाऊस सुरू झाला.",
    "திடீரென்று புத்தக மழை கொட்ட ஆரம்பித்தது.",
  ),
  say(
    "Just then, everyone forgot their own name.",
    "तभी सब लोग अपना-अपना नाम भूल गए।",
    "तेवढ्यात सगळे स्वतःचं नावच विसरले.",
    "அந்த நேரம் பார்த்து, எல்லோருக்கும் தங்கள் பெயரே மறந்துபோனது.",
  ),
  say(
    "Then the lights went out, and someone laughed.",
    "फिर बत्ती चली गई, और अंधेरे में कोई हँसा।",
    "मग लाइट गेली, आणि अंधारात कोणीतरी हसलं.",
    "அப்போது கரண்ட் போனது. இருட்டில் யாரோ சிரித்தார்கள்.",
  ),
  say(
    "But it turned out that this was all a film shoot.",
    "पर पता चला कि ये सब तो फ़िल्म की शूटिंग थी।",
    "पण नंतर कळलं, हे सगळं तर सिनेमाचं शूटिंग होतं.",
    "ஆனால் இதெல்லாம் சினிமா ஷூட்டிங் என்று பிறகுதான் தெரிந்தது.",
  ),
  say(
    "Out of nowhere, their old school principal walked in.",
    "तभी न जाने कहाँ से स्कूल के पुराने प्रिंसिपल आ गए।",
    "तेवढ्यात कुठूनतरी शाळेचे जुने मुख्याध्यापक आले.",
    "எங்கிருந்தோ பழைய பள்ளி முதல்வர் உள்ளே வந்தார்.",
  ),
  say(
    "At that moment, time started running backwards.",
    "उसी पल समय उल्टा चलने लगा।",
    "त्याच क्षणी वेळ उलटी चालायला लागली.",
    "அந்த நொடியே நேரம் பின்னோக்கி ஓட ஆரம்பித்தது.",
  ),
  say(
    "A letter arrived. It said: do not trust the tall one.",
    "एक चिट्ठी आई। उसमें लिखा था: लंबे वाले पर भरोसा मत करना।",
    "एक चिठ्ठी आली. त्यात लिहिलं होतं: उंच माणसावर विश्वास ठेवू नका.",
    "ஒரு கடிதம் வந்தது. அதில்: உயரமானவரை நம்பாதீர்கள்.",
  ),
  say(
    "Everything suddenly became very, very small.",
    "अचानक सब कुछ बहुत, बहुत छोटा हो गया।",
    "अचानक सगळं खूप, खूप छोटं झालं.",
    "திடீரென்று எல்லாமே குட்டிக் குட்டியாகிவிட்டது.",
  ),
];

/**
 * The secret words. The keys are how one starts in every language, so endings
 * count too: "समोस" also finds "समोसे". private.story_spots() looks for them.
 */
const secret = (en: string, hi: string, mr: string, ta: string, ...keys: string[]) => ({
  ...say(en, hi, mr, ta),
  keys,
});
const secrets = {
  samosa: secret("samosa", "समोसा", "समोसा", "சமோசா", "samosa", "समोस", "சமோசா"),
  umbrella: secret("umbrella", "छाता", "छत्री", "குடை", "umbrella", "छाता", "छाते", "छत्री", "छत्र्य", "குடை"),
  pyjamas: secret("pyjamas", "पजामा", "पायजमा", "பைஜாமா", "pyjama", "pajama", "पजाम", "पाजाम", "पायजम", "பைஜாமா"),
  elephant: secret("elephant", "हाथी", "हत्ती", "யானை", "elephant", "हाथी", "हाथिय", "हत्ती", "யானை"),
  pickle: secret("pickle", "अचार", "लोणचं", "ஊறுகாய்", "pickle", "अचार", "लोणच", "ஊறுகா"),
  coconut: secret("coconut", "नारियल", "नारळ", "தேங்காய்", "coconut", "नारियल", "नारळ", "தேங்கா"),
  moustache: secret("moustache", "मूँछ", "मिशी", "மீசை", "moustache", "mustache", "मूँछ", "मूंछ", "मिशी", "मिशा", "மீசை"),
  mosquito: secret("mosquito", "मच्छर", "डास", "கொசு", "mosquito", "मच्छर", "डास", "கொசு"),
  potato: secret("potato", "आलू", "बटाटा", "உருளைக்கிழங்கு", "potato", "आलू", "आलुओ", "बटाट", "உருளைக்கிழங்"),
  ladder: secret("ladder", "सीढ़ी", "शिडी", "ஏணி", "ladder", "सीढ़ी", "सीढ़िय", "शिडी", "ஏணி"),
  bucket: secret("bucket", "बाल्टी", "बादली", "வாளி", "bucket", "बाल्टी", "बाल्टिय", "बादली", "வாளி"),
  monkey: secret("monkey", "बंदर", "माकड", "குரங்கு", "monkey", "बंदर", "बन्दर", "माकड", "குரங்"),
  scissors: secret("scissors", "कैंची", "कात्री", "கத்தரிக்கோல்", "scissor", "कैंची", "कैंचिय", "कात्री", "கத்தரிக்கோ", "கத்திரிக்கோ"),
  sofa: secret("sofa", "सोफ़ा", "सोफा", "சோபா", "sofa", "सोफा", "सोफे", "सोफ्य", "சோபா", "சோஃபா"),
  onion: secret("onion", "प्याज़", "कांदा", "வெங்காயம்", "onion", "प्याज", "कांदा", "कांदे", "कांद्य", "வெங்காய"),
  jalebi: secret("jalebi", "जलेबी", "जिलेबी", "ஜிலேபி", "jalebi", "jilebi", "जलेबी", "जलेबिय", "जिलेबी", "जिलब", "जिलेब्य", "ஜிலேபி"),
  spoon: secret("spoon", "चम्मच", "चमचा", "கரண்டி", "spoon", "चम्मच", "चमचा", "चमचे", "चमच्य", "கரண்டி"),
  camel: secret("camel", "ऊँट", "उंट", "ஒட்டகம்", "camel", "ऊँट", "ऊंट", "उंट", "ஒட்டக"),
  socks: secret("socks", "मोज़े", "मोजे", "சாக்ஸ்", "socks", "sock", "मोजे", "मोजा", "சாக்ஸ"),
  lipstick: secret("lipstick", "लिपस्टिक", "लिपस्टिक", "லிப்ஸ்டிக்", "lipstick", "लिपस्टिक", "லிப்ஸ்டிக"),
  scooter: secret("scooter", "स्कूटर", "स्कूटर", "ஸ்கூட்டர்", "scooter", "स्कूटर", "ஸ்கூட்ட"),
  ring: secret("ring", "अंगूठी", "अंगठी", "மோதிரம்", "ring", "अंगूठ", "अँगूठ", "अंगठ", "மோதிர"),
  drum: secret("drum", "ढोल", "ढोल", "மேளம்", "drum", "ढोल", "மேள"),
  turban: secret("turban", "पगड़ी", "फेटा", "தலைப்பாகை", "turban", "पगड़", "फेटा", "फेट्य", "தலைப்பாக"),
  camera: secret("camera", "कैमरा", "कॅमेरा", "கேமரா", "camera", "कैमर", "कॅमेर", "கேமர", "கேமிர"),
  mirror: secret("mirror", "आईना", "आरसा", "கண்ணாடி", "mirror", "आईन", "आइन", "आरसा", "आरशा", "கண்ணாடி"),
  sweets: secret("sweets", "मिठाई", "मिठाई", "இனிப்பு", "sweet", "मिठाई", "मिठाइ", "இனிப்பு"),
  candle: secret("candle", "मोमबत्ती", "मेणबत्ती", "மெழுகுவர்த்தி", "candle", "मोमबत्त", "मेणबत्त", "மெழுகுவர்த்தி", "மெழுகுவத்தி"),
  torch: secret("torch", "टॉर्च", "टॉर्च", "டார்ச்", "torch", "टॉर्च", "टार्च", "டார்ச"),
  ticket: secret("ticket", "टिकट", "तिकीट", "டிக்கெட்", "ticket", "टिकट", "तिकीट", "तिकिट", "டிக்கெட", "டிக்கட"),
  suitcase: secret("suitcase", "सूटकेस", "सुटकेस", "சூட்கேஸ்", "suitcase", "सूटकेस", "सुटकेस", "சூட்கேஸ"),
  whistle: secret("whistle", "सीटी", "शिट्टी", "விசில்", "whistle", "सीटी", "सीटिय", "शिट्ट", "விசில"),
  key: secret("key", "चाबी", "चावी", "சாவி", "key", "चाबी", "चाबिय", "चाभी", "चावी", "चाव्य", "சாவி"),
  glasses: secret("glasses", "चश्मा", "चष्मा", "மூக்குக்கண்ணாடி", "glasses", "चश्म", "चष्म", "மூக்குக்"),
  blanket: secret("blanket", "कंबल", "ब्लँकेट", "போர்வை", "blanket", "कंबल", "कम्बल", "ब्लँकेट", "ब्लॅंकेट", "போர்வை"),
  pillow: secret("pillow", "तकिया", "उशी", "தலையணை", "pillow", "तकिय", "तकिए", "उशी", "தலையண"),
  shadow: secret("shadow", "परछाई", "सावली", "நிழல்", "shadow", "परछा", "सावल", "நிழல"),
  chalk: secret("chalk", "चॉक", "खडू", "சாக்பீஸ்", "chalk", "चॉक", "खडू", "சாக்பீஸ"),
  homework: secret("homework", "होमवर्क", "गृहपाठ", "வீட்டுப்பாடம்", "homework", "होमवर्क", "गृहपाठ", "வீட்டுப்பாட", "ஹோம்வொர்க"),
  frog: secret("frog", "मेंढक", "बेडूक", "தவளை", "frog", "मेंढक", "मेढक", "बेडूक", "बेडक", "தவளை"),
  rocket: secret("rocket", "रॉकेट", "रॉकेट", "ராக்கெட்", "rocket", "रॉकेट", "राकेट", "ராக்கெட"),
  owl: secret("owl", "उल्लू", "घुबड", "ஆந்தை", "owl", "उल्लू", "उल्लुओ", "घुबड", "ஆந்தை"),
  parrot: secret("parrot", "तोता", "पोपट", "கிளி", "parrot", "तोता", "तोते", "पोपट", "கிளி"),
  slippers: secret("slippers", "चप्पल", "चप्पल", "செருப்பு", "slipper", "चप्पल", "செருப்ப"),
  conductor: secret("conductor", "कंडक्टर", "कंडक्टर", "கண்டக்டர்", "conductor", "कंडक्टर", "कन्डक्टर", "கண்டக்டர"),
  driver: secret("driver", "ड्राइवर", "ड्रायव्हर", "டிரைவர்", "driver", "ड्राइवर", "ड्राईवर", "ड्रायव्हर", "டிரைவர"),
  biscuit: secret("biscuit", "बिस्किट", "बिस्कीट", "பிஸ்கட்", "biscuit", "बिस्किट", "बिस्कुट", "बिस्कीट", "பிஸ்கட", "பிஸ்கெட"),
  rooster: secret("rooster", "मुर्गा", "कोंबडा", "சேவல்", "rooster", "मुर्गा", "मुर्गे", "कोंबडा", "कोंबड्य", "சேவல"),
  bicycle: secret("bicycle", "साइकिल", "सायकल", "சைக்கிள்", "bicycle", "cycle", "साइकिल", "साईकिल", "सायकल", "சைக்கிள"),
  chilli: secret("chilli", "मिर्च", "मिरची", "மிளகாய்", "chilli", "chili", "मिर्च", "मिरची", "मिरच्य", "மிளகா"),
  coin: secret("coin", "सिक्का", "नाणं", "நாணயம்", "coin", "सिक्क", "नाण", "நாணய"),
  newspaper: secret("newspaper", "अख़बार", "वर्तमानपत्र", "செய்தித்தாள்", "newspaper", "अखबार", "वर्तमानपत्र", "செய்தித்தா"),
  gloves: secret("gloves", "दस्ताने", "हातमोजे", "கையுறை", "glove", "दस्तान", "हातमोज", "கையுற"),
  bookmark: secret("bookmark", "बुकमार्क", "बुकमार्क", "புக்மார்க்", "bookmark", "बुकमार्क", "புக்மார்க"),
  librarian: secret("librarian", "लाइब्रेरियन", "ग्रंथपाल", "நூலகர்", "librarian", "लाइब्रेरियन", "ग्रंथपाल", "நூலகர"),
  telescope: secret("telescope", "दूरबीन", "दुर्बीण", "தொலைநோக்கி", "telescope", "दूरबीन", "दुर्बीण", "दुर्बिण", "தொலைநோக்கி"),
  sweater: secret("sweater", "स्वेटर", "स्वेटर", "ஸ்வெட்டர்", "sweater", "स्वेटर", "ஸ்வெட்டர"),
  throne: secret("throne", "सिंहासन", "सिंहासन", "சிம்மாசனம்", "throne", "सिंहासन", "சிம்மாசன"),
  sword: secret("sword", "तलवार", "तलवार", "வாள்", "sword", "तलवार", "வாள்", "வாளை", "வாளால்"),
  alarm: secret("alarm", "अलार्म", "अलार्म", "அலாரம்", "alarm", "अलार्म", "அலார"),
};

const mix = <T,>(list: T[]) =>
  list
    .map((item) => ({ item, at: Math.random() }))
    .toSorted((a, b) => a.at - b.at)
    .map(({ item }) => item);

/** An opening, a twist, and a secret word for every turn. */
export function makeStory() {
  const [opening, words] = mix(openings)[0];
  return {
    opening,
    twist: mix(twists)[0],
    words: mix(words.split(" ")).slice(0, 10).map((word) => secrets[word as keyof typeof secrets]),
  };
}
