import type { Language } from "@/lib/i18n/languages";
import type { Genre } from "./shared";

type Text = { title: string; author: string; blurb: string };

export type BookData = {
  slug: string;
  /** Project Gutenberg number. Every text here is out of copyright. */
  gutenberg: number;
  year: number | null;
  /** The first genre decides which shelf the book stands on. */
  genres: [Genre, ...Genre[]];
  /**
   * A scan of a real early edition. Some first editions had blank covers, so
   * those show their printed title page. The size is that of the image file.
   */
  cover: {
    kind: "cover" | "titlePage";
    year: number;
    width: number;
    height: number;
    url: string;
  };
  /** The first words of the book, exactly as printed. */
  opening: string;
  /** The painting inside the cover. All are public domain or CC0. */
  art: { title: string; artist: string; url: string };
  /** English is used where a language is missing. */
  text: { en: Text } & Partial<Record<Language, Text>>;
  /** Other spellings people may search for. */
  aliases?: string[];
};

export const books: BookData[] = [
  {
    "slug": "pride-and-prejudice",
    "gutenberg": 1342,
    "year": 1813,
    "genres": [
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1894,
      "width": 616,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/1342"
    },
    "opening": "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife.",
    "art": {
      "title": "Mr and Mrs Andrews",
      "artist": "Thomas Gainsborough",
      "url": "https://commons.wikimedia.org/wiki/File:Thomas_Gainsborough_-_Mr._und_Mrs._Andrews_(c._1750).jpg"
    },
    "text": {
      "en": {
        "title": "Pride and Prejudice",
        "author": "Jane Austen",
        "blurb": "Elizabeth Bennet decides in one evening that she cannot stand Mr Darcy. It takes her a whole book, and one astonishing letter, to find out how wrong she was."
      },
      "hi": {
        "title": "प्राइड एंड प्रेजुडिस",
        "author": "जेन ऑस्टेन",
        "blurb": "एलिज़ाबेथ एक ही शाम में तय कर लेती है कि मिस्टर डार्सी उसे बिल्कुल पसंद नहीं। वह कितनी ग़लत थी, यह समझने में उसे पूरी किताब और एक हैरान कर देने वाली चिट्ठी लगती है।"
      },
      "mr": {
        "title": "प्राइड अँड प्रेज्युडिस",
        "author": "जेन ऑस्टेन",
        "blurb": "एलिझाबेथ एका संध्याकाळीच ठरवते की तिला मिस्टर डार्सी अजिबात आवडत नाहीत. आपण किती चुकलो हे कळायला तिला अख्खं पुस्तक आणि एक थक्क करणारं पत्र लागतं."
      },
      "ta": {
        "title": "ப்ரைட் அண்ட் ப்ரெஜுடிஸ்",
        "author": "ஜேன் ஆஸ்டின்",
        "blurb": "மிஸ்டர் டார்சியைப் பிடிக்கவில்லை என்று எலிசபெத் ஒரே மாலையில் முடிவு செய்கிறாள். அது எவ்வளவு தவறு என்று புரிய அவளுக்கு ஒரு முழுப் புத்தகமும் ஒரு வியப்பான கடிதமும் தேவைப்படுகின்றன."
      }
    }
  },
  {
    "slug": "emma",
    "gutenberg": 158,
    "year": 1815,
    "genres": [
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1816,
      "width": 541,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:EmmaTitlePage.jpg"
    },
    "opening": "Emma Woodhouse, handsome, clever, and rich, with a comfortable home and happy disposition, seemed to unite some of the best blessings of existence",
    "art": {
      "title": "Wivenhoe Park, Essex",
      "artist": "John Constable",
      "url": "https://commons.wikimedia.org/wiki/File:John_Constable_-_Wivenhoe_Park,_Essex_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "Emma",
        "author": "Jane Austen",
        "blurb": "Emma Woodhouse is sure she knows who everyone in the village should marry. She is wrong about all of them, and most of all about herself."
      },
      "hi": {
        "title": "एमा",
        "author": "जेन ऑस्टेन",
        "blurb": "एमा को पूरा यक़ीन है कि गाँव में किसकी शादी किससे होनी चाहिए, यह उसे पता है। वह सबके बारे में ग़लत निकलती है, और सबसे ज़्यादा अपने बारे में।"
      },
      "mr": {
        "title": "एमा",
        "author": "जेन ऑस्टेन",
        "blurb": "गावात कुणाचं लग्न कुणाशी व्हावं हे आपल्याला नक्की कळतं, असं एमाला वाटतं. तिचे सगळेच अंदाज चुकतात, आणि सर्वांत जास्त स्वतःबद्दलचा."
      },
      "ta": {
        "title": "எம்மா",
        "author": "ஜேன் ஆஸ்டின்",
        "blurb": "ஊரில் யார் யாரைத் திருமணம் செய்ய வேண்டும் என்று தனக்குத் தெரியும் என எம்மா நம்புகிறாள். எல்லோரைப் பற்றியும் அவள் கணிப்பு தவறுகிறது, தன்னைப் பற்றித்தான் மிக அதிகமாக."
      }
    }
  },
  {
    "slug": "jane-eyre",
    "gutenberg": 1260,
    "year": 1847,
    "genres": [
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1897,
      "width": 606,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/1260"
    },
    "opening": "There was no possibility of taking a walk that day.",
    "art": {
      "title": "Interior with a woman seen from behind",
      "artist": "Vilhelm Hammershøi",
      "url": "https://commons.wikimedia.org/wiki/File:Vilhelm_Hammershoi_-_Interieur_mit_Rueckenansicht_einer_Frau_-_1903-1904_-_Randers_Kunstmuseum.jpg"
    },
    "text": {
      "en": {
        "title": "Jane Eyre",
        "author": "Charlotte Brontë",
        "blurb": "A penniless governess takes a job in a lonely mansion. She falls for its brooding master, and hears laughter at night from a floor where nobody is meant to live."
      },
      "hi": {
        "title": "जेन आयर",
        "author": "शार्लट ब्रॉन्टे",
        "blurb": "एक ग़रीब गवर्नेस सुनसान हवेली में नौकरी करने आती है। उसे वहाँ के गंभीर मालिक से प्यार हो जाता है, और रात को उस मंज़िल से हँसी सुनाई देती है जहाँ कोई नहीं रहता।"
      },
      "mr": {
        "title": "जेन आयर",
        "author": "शार्लट ब्राँटे",
        "blurb": "एक गरीब गव्हर्नेस एकाकी वाड्यात नोकरीला येते. तिथल्या गंभीर मालकावर तिचं प्रेम जडतं, आणि रात्री जिथे कोणीच राहत नाही त्या मजल्यावरून हसू ऐकू येतं."
      },
      "ta": {
        "title": "ஜேன் ஐர்",
        "author": "சார்லட் பிராண்டி",
        "blurb": "ஏழை ஆசிரியை ஒருத்தி தனிமையான மாளிகையில் வேலைக்குச் சேர்கிறாள். அதன் உரிமையாளர் மீது காதல் கொள்கிறாள். யாருமே வசிக்காத மாடியிலிருந்து இரவில் சிரிப்பொலி கேட்கிறது."
      }
    }
  },
  {
    "slug": "wuthering-heights",
    "gutenberg": 768,
    "year": 1847,
    "genres": [
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1847,
      "width": 558,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Houghton_Lowell_1238.5_(A)_-_Wuthering_Heights,_1847.jpg"
    },
    "opening": "1801—I have just returned from a visit to my landlord—the solitary neighbour that I shall be troubled with.",
    "art": {
      "title": "View of Toledo",
      "artist": "El Greco",
      "url": "https://commons.wikimedia.org/wiki/File:View_of_Toledo_MET_DP349564.jpg"
    },
    "text": {
      "en": {
        "title": "Wuthering Heights",
        "author": "Emily Brontë",
        "blurb": "Heathcliff loves Cathy. Cathy marries someone else. What follows is a storm of love and revenge that lasts for two generations on the wild Yorkshire moors."
      },
      "hi": {
        "title": "वदरिंग हाइट्स",
        "author": "एमिली ब्रॉन्टे",
        "blurb": "हीथक्लिफ़ कैथी से प्यार करता है, पर कैथी किसी और से शादी कर लेती है। फिर यॉर्कशायर के वीरान मैदानों में प्यार और बदले का ऐसा तूफ़ान उठता है जो दो पीढ़ियों तक नहीं थमता।"
      },
      "mr": {
        "title": "वदरिंग हाइट्स",
        "author": "एमिली ब्राँटे",
        "blurb": "हीथक्लिफचं कॅथीवर प्रेम आहे, पण ती दुसऱ्याशीच लग्न करते. मग यॉर्कशायरच्या उजाड माळरानावर प्रेम आणि सूडाचं असं वादळ उठतं, जे दोन पिढ्या शमत नाही."
      },
      "ta": {
        "title": "வதரிங் ஹைட்ஸ்",
        "author": "எமிலி பிராண்டி",
        "blurb": "ஹீத்கிளிஃப் கேத்தியைக் காதலிக்கிறான். அவளோ வேறொருவரை மணக்கிறாள். யார்க்‌ஷயரின் வெறிச்சோடிய மேடுகளில் காதலும் பழிவாங்கலும் இரண்டு தலைமுறைகள் புயலாக வீசுகின்றன."
      }
    }
  },
  {
    "slug": "dorian-gray",
    "gutenberg": 174,
    "year": 1890,
    "genres": [
      "classics",
      "mystery"
    ],
    "cover": {
      "kind": "cover",
      "year": 1890,
      "width": 630,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Lippincott_doriangray.jpg"
    },
    "opening": "The studio was filled with the rich odour of roses",
    "art": {
      "title": "Dr. Pozzi at Home",
      "artist": "John Singer Sargent",
      "url": "https://commons.wikimedia.org/wiki/File:Pozzi,_Samuel_-_Par_Sargent.jpg"
    },
    "text": {
      "en": {
        "title": "The Picture of Dorian Gray",
        "author": "Oscar Wilde",
        "blurb": "Dorian stays young and beautiful for ever. His portrait, locked in the attic, grows old in his place and shows every cruel thing he has done."
      },
      "hi": {
        "title": "द पिक्चर ऑफ़ डोरियन ग्रे",
        "author": "ऑस्कर वाइल्ड",
        "blurb": "डोरियन हमेशा जवान और सुंदर बना रहता है। उसकी जगह बूढ़ी होती है अटारी में बंद उसकी तस्वीर, जिस पर उसका हर ज़ुल्म दिखाई देता है।"
      },
      "mr": {
        "title": "द पिक्चर ऑफ डोरियन ग्रे",
        "author": "ऑस्कर वाइल्ड",
        "blurb": "डोरियन कायम तरुण आणि देखणा राहतो. त्याच्याऐवजी म्हातारं होतं ते माळ्यावर कुलूपबंद असलेलं त्याचं चित्र, ज्यावर त्याचं प्रत्येक क्रूर कृत्य उमटतं."
      },
      "ta": {
        "title": "தி பிக்சர் ஆஃப் டோரியன் கிரே",
        "author": "ஆஸ்கார் வைல்ட்",
        "blurb": "டோரியன் என்றும் இளமையாகவும் அழகாகவும் இருக்கிறான். பூட்டிய அறையில் இருக்கும் அவனது ஓவியம் அவனுக்குப் பதிலாக முதுமை அடைந்து, அவன் செய்த ஒவ்வொரு கொடுமையையும் காட்டுகிறது."
      }
    }
  },
  {
    "slug": "christmas-carol",
    "gutenberg": 46,
    "year": 1843,
    "genres": [
      "classics",
      "children"
    ],
    "cover": {
      "kind": "cover",
      "year": 1843,
      "width": 596,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Charles_Dickens-A_Christmas_Carol-Cloth-First_Edition_1843.jpg"
    },
    "opening": "Marley was dead: to begin with. There is no doubt whatever about that.",
    "art": {
      "title": "The Magpie",
      "artist": "Claude Monet",
      "url": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_The_Magpie_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "A Christmas Carol",
        "author": "Charles Dickens",
        "blurb": "The meanest man in London has one night, and three ghosts, to become a better person. Short enough to finish in an evening."
      },
      "hi": {
        "title": "अ क्रिसमस कैरल",
        "author": "चार्ल्स डिकेंस",
        "blurb": "लंदन के सबसे कंजूस आदमी के पास बेहतर इंसान बनने के लिए बस एक रात है, और तीन भूत। इतनी छोटी कि एक शाम में पूरी हो जाए।"
      },
      "mr": {
        "title": "अ ख्रिसमस कॅरल",
        "author": "चार्ल्स डिकन्स",
        "blurb": "लंडनमधल्या सर्वांत कंजूष माणसाकडे चांगला माणूस बनण्यासाठी फक्त एक रात्र आहे, आणि तीन भुतं. एका संध्याकाळीत वाचून होईल इतकं छोटं पुस्तक."
      },
      "ta": {
        "title": "எ கிறிஸ்துமஸ் கேரல்",
        "author": "சார்லஸ் டிக்கன்ஸ்",
        "blurb": "லண்டனின் மிகப் பெரிய கஞ்சனுக்கு நல்ல மனிதனாக மாற ஒரே ஓர் இரவும் மூன்று பேய்களும் மட்டுமே உள்ளன. ஒரே மாலையில் படித்து முடிக்கலாம்."
      }
    }
  },
  {
    "slug": "great-expectations",
    "gutenberg": 1400,
    "year": 1861,
    "genres": [
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1861,
      "width": 580,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Greatexpectations_vol1.jpg"
    },
    "opening": "My father’s family name being Pirrip, and my Christian name Philip, my infant tongue could make of both names nothing longer or more explicit than Pip.",
    "art": {
      "title": "Sunset over the Marshes",
      "artist": "Martin Johnson Heade",
      "url": "https://commons.wikimedia.org/wiki/File:MJ_Heade_Sunset_Over_the_Marshes_1890-1904.jpg"
    },
    "text": {
      "en": {
        "title": "Great Expectations",
        "author": "Charles Dickens",
        "blurb": "A poor boy helps a runaway convict on the marshes. Years later a stranger’s fortune makes him a gentleman, and he is sure he knows who sent it."
      },
      "hi": {
        "title": "ग्रेट एक्सपेक्टेशंस",
        "author": "चार्ल्स डिकेंस",
        "blurb": "एक ग़रीब लड़का दलदल में एक भागे हुए क़ैदी की मदद करता है। बरसों बाद किसी अनजान की दौलत उसे बड़ा आदमी बना देती है, और उसे लगता है कि वह जानता है यह किसने भेजी।"
      },
      "mr": {
        "title": "ग्रेट एक्स्पेक्टेशन्स",
        "author": "चार्ल्स डिकन्स",
        "blurb": "एक गरीब मुलगा दलदलीत एका पळालेल्या कैद्याला मदत करतो. अनेक वर्षांनी कुणा अनोळखी माणसाच्या पैशामुळे तो मोठा माणूस होतो, आणि तो पैसा कुणी पाठवला हे आपल्याला माहीत आहे असं त्याला वाटतं."
      },
      "ta": {
        "title": "கிரேட் எக்ஸ்பெக்டேஷன்ஸ்",
        "author": "சார்லஸ் டிக்கன்ஸ்",
        "blurb": "சதுப்பு நிலத்தில் தப்பி ஓடிய ஒரு கைதிக்கு ஓர் ஏழைச் சிறுவன் உதவுகிறான். பல ஆண்டுகள் கழித்து யாரோ தந்த செல்வம் அவனைப் பெரிய மனிதனாக்குகிறது. அதை அனுப்பியது யார் என்று தனக்குத் தெரியும் என நினைக்கிறான்."
      }
    },
    "aliases": [
      "Pip",
      "Miss Havisham"
    ]
  },
  {
    "slug": "tale-of-two-cities",
    "gutenberg": 98,
    "year": 1859,
    "genres": [
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1859,
      "width": 526,
      "height": 784,
      "url": "https://www.gutenberg.org/ebooks/98"
    },
    "opening": "It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness",
    "art": {
      "title": "The Bastille in the First Days of its Demolition",
      "artist": "Hubert Robert",
      "url": "https://commons.wikimedia.org/wiki/File:The_Bastille_in_the_first_days_of_its_demolition,_by_Hubert_Robert_(cropped).jpg"
    },
    "text": {
      "en": {
        "title": "A Tale of Two Cities",
        "author": "Charles Dickens",
        "blurb": "London is quiet and Paris is about to explode. Two men who look alike love the same woman, and the guillotine is waiting for one of them."
      },
      "hi": {
        "title": "अ टेल ऑफ़ टू सिटीज़",
        "author": "चार्ल्स डिकेंस",
        "blurb": "लंदन शांत है और पेरिस में क्रांति भड़कने वाली है। एक जैसी शक्ल वाले दो आदमी एक ही औरत से प्यार करते हैं, और गिलोटिन उनमें से एक का इंतज़ार कर रही है।"
      },
      "mr": {
        "title": "अ टेल ऑफ टू सिटीज",
        "author": "चार्ल्स डिकन्स",
        "blurb": "लंडन शांत आहे आणि पॅरिसमध्ये क्रांती पेटणार आहे. सारख्या चेहऱ्याची दोन माणसं एकाच स्त्रीवर प्रेम करतात, आणि गिलोटिन त्यांच्यापैकी एकाची वाट बघतंय."
      },
      "ta": {
        "title": "எ டேல் ஆஃப் டூ சிட்டீஸ்",
        "author": "சார்லஸ் டிக்கன்ஸ்",
        "blurb": "லண்டன் அமைதியாக இருக்கிறது, பாரிஸில் புரட்சி வெடிக்கப் போகிறது. ஒரே முகச் சாயல் கொண்ட இருவர் ஒரே பெண்ணைக் காதலிக்கிறார்கள். அவர்களில் ஒருவருக்காகக் கில்லட்டின் காத்திருக்கிறது."
      }
    }
  },
  {
    "slug": "sherlock-holmes",
    "gutenberg": 1661,
    "year": 1892,
    "genres": [
      "mystery"
    ],
    "cover": {
      "kind": "cover",
      "year": 1892,
      "width": 642,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/1661"
    },
    "opening": "To Sherlock Holmes she is always the woman.",
    "art": {
      "title": "Reflections on the Thames, Westminster",
      "artist": "John Atkinson Grimshaw",
      "url": "https://commons.wikimedia.org/wiki/File:Reflections_on_the_Thames,_Westminster_-_Grimshaw,_John_Atkinson.jpg"
    },
    "text": {
      "en": {
        "title": "The Adventures of Sherlock Holmes",
        "author": "Arthur Conan Doyle",
        "blurb": "Twelve cases, one impossible mind. A league of red-headed men, a deadly speckled band, and the only woman who ever outsmarted him."
      },
      "hi": {
        "title": "द एडवेंचर्स ऑफ़ शरलॉक होम्स",
        "author": "आर्थर कॉनन डॉयल",
        "blurb": "बारह मामले और एक अद्भुत दिमाग़। लाल बालों वालों का संघ, एक जानलेवा चित्तीदार पट्टी, और वह अकेली औरत जिसने होम्स को मात दी।"
      },
      "mr": {
        "title": "द अ‍ॅडव्हेंचर्स ऑफ शेरलॉक होम्स",
        "author": "आर्थर कॉनन डॉयल",
        "blurb": "बारा प्रकरणं आणि एक विलक्षण बुद्धी. लाल केसवाल्यांचा संघ, एक जीवघेणा ठिपकेदार पट्टा, आणि होम्सला मात देणारी एकमेव स्त्री."
      },
      "ta": {
        "title": "தி அட்வென்சர்ஸ் ஆஃப் ஷெர்லாக் ஹோம்ஸ்",
        "author": "ஆர்தர் கோனன் டாய்ல்",
        "blurb": "பன்னிரண்டு வழக்குகள், ஓர் அசாத்திய மூளை. செந்நிற முடிக்காரர்களின் சங்கம், உயிரைப் பறிக்கும் புள்ளிப் பட்டை, ஹோம்ஸையே வென்ற ஒரே பெண்."
      }
    }
  },
  {
    "slug": "hound-of-the-baskervilles",
    "gutenberg": 2852,
    "year": 1902,
    "genres": [
      "mystery"
    ],
    "cover": {
      "kind": "cover",
      "year": 1902,
      "width": 443,
      "height": 698,
      "url": "https://www.gutenberg.org/ebooks/2852"
    },
    "opening": "Mr. Sherlock Holmes, who was usually very late in the mornings, save upon those not infrequent occasions when he was up all night, was seated at the breakfast table.",
    "art": {
      "title": "At the Park Gate",
      "artist": "John Atkinson Grimshaw",
      "url": "https://commons.wikimedia.org/wiki/File:John_Atkinson_Grimshaw,_At_The_Park_Gate,_1878.jpg"
    },
    "text": {
      "en": {
        "title": "The Hound of the Baskervilles",
        "author": "Arthur Conan Doyle",
        "blurb": "A family curse, a lonely moor and the footprints of a gigantic hound. Holmes does not believe in ghosts, but something out there is killing."
      },
      "hi": {
        "title": "द हाउंड ऑफ़ द बास्करविल्स",
        "author": "आर्थर कॉनन डॉयल",
        "blurb": "एक ख़ानदानी श्राप, एक सुनसान बंजर इलाक़ा और एक विशाल शिकारी कुत्ते के पंजों के निशान। होम्स भूतों को नहीं मानते, पर वहाँ कुछ तो है जो जान ले रहा है।"
      },
      "mr": {
        "title": "द हाउंड ऑफ द बास्करव्हिल्स",
        "author": "आर्थर कॉनन डॉयल",
        "blurb": "एका घराण्याला लागलेला शाप, निर्जन माळरान आणि एका अवाढव्य कुत्र्याच्या पावलांचे ठसे. होम्सचा भुतांवर विश्वास नाही, पण तिथे काहीतरी आहे जे जीव घेतंय."
      },
      "ta": {
        "title": "தி ஹவுண்ட் ஆஃப் தி பாஸ்கர்வில்ஸ்",
        "author": "ஆர்தர் கோனன் டாய்ல்",
        "blurb": "ஒரு குடும்பத்தைத் தொடரும் சாபம், ஆளில்லாத பொட்டல்வெளி, ராட்சத வேட்டை நாயின் காலடித் தடங்கள். ஹோம்ஸுக்குப் பேய்களில் நம்பிக்கை இல்லை, ஆனால் அங்கே ஏதோ ஒன்று உயிர்களைப் பறிக்கிறது."
      }
    },
    "aliases": [
      "Sherlock Holmes",
      "शरलॉक होम्स",
      "शेरलॉक होम्स",
      "ஷெர்லாக் ஹோம்ஸ்"
    ]
  },
  {
    "slug": "dracula",
    "gutenberg": 345,
    "year": 1897,
    "genres": [
      "mystery"
    ],
    "cover": {
      "kind": "cover",
      "year": 1897,
      "width": 644,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Dracula-First-Edition-1897.jpg"
    },
    "opening": "Left Munich at 8:35 P. M., on 1st May, arriving at Vienna early next morning; should have arrived at 6:46, but train was an hour late.",
    "art": {
      "title": "Abbey in the Oakwood",
      "artist": "Caspar David Friedrich",
      "url": "https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Abtei_im_Eichwald_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "Dracula",
        "author": "Bram Stoker",
        "blurb": "A young lawyer visits a castle in Transylvania and notices his host has no reflection. Told through diaries and letters, so you find out only as fast as they do."
      },
      "hi": {
        "title": "ड्रैकुला",
        "author": "ब्रैम स्टोकर",
        "blurb": "एक नौजवान वकील ट्रांसिल्वेनिया के क़िले में पहुँचता है और देखता है कि मेज़बान का आईने में अक्स ही नहीं है। कहानी डायरियों और चिट्ठियों से खुलती है, इसलिए राज़ आपको भी उनके साथ ही पता चलता है।"
      },
      "mr": {
        "title": "ड्रॅक्युला",
        "author": "ब्रॅम स्टोकर",
        "blurb": "एक तरुण वकील ट्रान्सिल्व्हेनियातल्या किल्ल्यात जातो आणि त्याच्या लक्षात येतं की यजमानाचं आरशात प्रतिबिंबच दिसत नाही. गोष्ट डायऱ्या आणि पत्रांतून उलगडते, म्हणून रहस्य तुम्हालाही त्यांच्यासोबतच कळतं."
      },
      "ta": {
        "title": "டிராகுலா",
        "author": "பிராம் ஸ்டோக்கர்",
        "blurb": "இளம் வழக்கறிஞர் ஒருவர் டிரான்சில்வேனியக் கோட்டைக்குச் செல்கிறார். அங்கே விருந்தளிப்பவருக்குக் கண்ணாடியில் பிம்பமே இல்லை. நாட்குறிப்புகளும் கடிதங்களும் மெல்ல மெல்ல உண்மையைச் சொல்கின்றன."
      }
    }
  },
  {
    "slug": "frankenstein",
    "gutenberg": 84,
    "year": 1818,
    "genres": [
      "mystery",
      "scifi"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1818,
      "width": 534,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Frankenstein_1818_edition_title_page.jpg"
    },
    "opening": "You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.",
    "art": {
      "title": "Wanderer above the Sea of Fog",
      "artist": "Caspar David Friedrich",
      "url": "https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg"
    },
    "text": {
      "en": {
        "title": "Frankenstein",
        "author": "Mary Shelley",
        "blurb": "A student builds a living man, then runs away from him. The creature only wanted a friend. Mary Shelley began writing it at eighteen."
      },
      "hi": {
        "title": "फ़्रैंकनस्टाइन",
        "author": "मैरी शेली",
        "blurb": "एक छात्र जीता-जागता इंसान बनाता है और फिर उसी से डरकर भाग जाता है। उस प्राणी को बस एक दोस्त चाहिए था। मैरी शेली ने इसे अठारह साल की उम्र में लिखना शुरू किया था।"
      },
      "mr": {
        "title": "फ्रँकेन्स्टाइन",
        "author": "मेरी शेली",
        "blurb": "एक विद्यार्थी जिवंत माणूस घडवतो आणि मग त्यालाच घाबरून पळून जातो. त्या जिवाला फक्त एक मित्र हवा होता. मेरी शेलीने हे अठराव्या वर्षी लिहायला सुरुवात केली."
      },
      "ta": {
        "title": "ஃபிராங்கன்ஸ்டைன்",
        "author": "மேரி ஷெல்லி",
        "blurb": "ஒரு மாணவன் உயிருள்ள மனிதனை உருவாக்கி, பிறகு அவனைக் கண்டே ஓடுகிறான். அந்த உயிருக்குத் தேவைப்பட்டது ஒரு நண்பன் மட்டுமே. மேரி ஷெல்லி இதைப் பதினெட்டு வயதில் எழுதத் தொடங்கினார்."
      }
    }
  },
  {
    "slug": "moby-dick",
    "gutenberg": 2701,
    "year": 1851,
    "genres": [
      "adventure",
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1851,
      "width": 582,
      "height": 960,
      "url": "https://archive.org/details/mobydickorwhale01melv"
    },
    "opening": "Call me Ishmael.",
    "art": {
      "title": "The Great Wave off Kanagawa",
      "artist": "Katsushika Hokusai",
      "url": "https://commons.wikimedia.org/wiki/File:Great_Wave_off_Kanagawa2.jpg"
    },
    "text": {
      "en": {
        "title": "Moby Dick",
        "author": "Herman Melville",
        "blurb": "Captain Ahab lost his leg to a white whale. Now he will chase it across every ocean, whatever it costs his ship and his crew."
      },
      "hi": {
        "title": "मोबी डिक",
        "author": "हरमन मेलविल",
        "blurb": "एक सफ़ेद व्हेल ने कैप्टन एहैब की टाँग छीन ली थी। अब वह हर समंदर में उसका पीछा करेगा, चाहे जहाज़ और साथियों को कोई भी क़ीमत चुकानी पड़े।"
      },
      "mr": {
        "title": "मोबी डिक",
        "author": "हर्मन मेलव्हिल",
        "blurb": "एका पांढऱ्या देवमाशाने कॅप्टन एहॅबचा पाय हिरावला. आता तो प्रत्येक समुद्रात त्याचा पाठलाग करणार, जहाज आणि खलाशांना कितीही किंमत मोजावी लागली तरी."
      },
      "ta": {
        "title": "மோபி டிக்",
        "author": "ஹெர்மன் மெல்வில்",
        "blurb": "வெள்ளைத் திமிங்கலம் ஒன்று கேப்டன் ஆஹாபின் காலைப் பறித்தது. கப்பலுக்கும் குழுவுக்கும் என்ன ஆனாலும் சரி, எல்லாக் கடல்களிலும் அதைத் துரத்த அவர் புறப்படுகிறார்."
      }
    }
  },
  {
    "slug": "treasure-island",
    "gutenberg": 120,
    "year": 1883,
    "genres": [
      "adventure",
      "children"
    ],
    "cover": {
      "kind": "cover",
      "year": 1911,
      "width": 644,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/120"
    },
    "opening": "Squire Trelawney, Dr. Livesey, and the rest of these gentlemen having asked me to write down the whole particulars about Treasure Island",
    "art": {
      "title": "The Ninth Wave",
      "artist": "Ivan Aivazovsky",
      "url": "https://commons.wikimedia.org/wiki/File:Hovhannes_Aivazovsky_-_The_Ninth_Wave_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "Treasure Island",
        "author": "Robert Louis Stevenson",
        "blurb": "A boy, a map and a ship full of men he should not trust. Nearly every pirate you have ever imagined began here, with Long John Silver."
      },
      "hi": {
        "title": "ट्रेज़र आइलैंड",
        "author": "रॉबर्ट लुई स्टीवेंसन",
        "blurb": "एक लड़का, एक नक़्शा और जहाज़ भर ऐसे लोग जिन पर भरोसा नहीं करना चाहिए। आपने जितने भी समुद्री डाकू सोचे हैं, लगभग सब यहीं से, लॉन्ग जॉन सिल्वर से शुरू हुए।"
      },
      "mr": {
        "title": "ट्रेझर आयलंड",
        "author": "रॉबर्ट लुई स्टीव्हन्सन",
        "blurb": "एक मुलगा, एक नकाशा आणि जहाजभर अशी माणसं ज्यांच्यावर विश्वास ठेवू नये. तुम्ही कल्पना केलेला जवळजवळ प्रत्येक समुद्री चाचा इथूनच, लाँग जॉन सिल्व्हरपासून सुरू झाला."
      },
      "ta": {
        "title": "டிரெஷர் ஐலண்ட்",
        "author": "ராபர்ட் லூயிஸ் ஸ்டீவன்சன்",
        "blurb": "ஒரு சிறுவன், ஒரு வரைபடம், நம்பக் கூடாத மனிதர்கள் நிறைந்த ஒரு கப்பல். நாம் கற்பனை செய்யும் கடற்கொள்ளையர்கள் பெரும்பாலும் இங்கிருந்துதான், லாங் ஜான் சில்வரிடமிருந்து, பிறந்தார்கள்."
      }
    }
  },
  {
    "slug": "jekyll-and-hyde",
    "gutenberg": 43,
    "year": 1886,
    "genres": [
      "mystery",
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1886,
      "width": 600,
      "height": 940,
      "url": "https://commons.wikimedia.org/wiki/File:Jekyll_and_Hyde_Title.jpg"
    },
    "opening": "Mr. Utterson the lawyer was a man of a rugged countenance that was never lighted by a smile",
    "art": {
      "title": "Nocturne: Blue and Gold – Old Battersea Bridge",
      "artist": "James McNeill Whistler",
      "url": "https://commons.wikimedia.org/wiki/File:James_Abbot_McNeill_Whistler_006.jpg"
    },
    "text": {
      "en": {
        "title": "Dr Jekyll and Mr Hyde",
        "author": "Robert Louis Stevenson",
        "blurb": "A kind doctor has left everything he owns to a cruel stranger. His lawyer wants to know why. A short, dark book for one evening."
      },
      "hi": {
        "title": "डॉ. जेकिल एंड मिस्टर हाइड",
        "author": "रॉबर्ट लुई स्टीवेंसन",
        "blurb": "एक नेक डॉक्टर ने अपना सब कुछ एक बेरहम अजनबी के नाम कर दिया है। उनका वकील जानना चाहता है कि क्यों। एक शाम में पढ़ने लायक़ छोटी, डरावनी कहानी।"
      },
      "mr": {
        "title": "डॉ. जेकिल अँड मिस्टर हाइड",
        "author": "रॉबर्ट लुई स्टीव्हन्सन",
        "blurb": "एका भल्या डॉक्टरने आपलं सगळं काही एका क्रूर अनोळखी माणसाच्या नावावर केलंय. त्यांच्या वकिलाला जाणून घ्यायचंय, का? एका संध्याकाळीत वाचून होणारी छोटी, गूढ गोष्ट."
      },
      "ta": {
        "title": "டாக்டர் ஜெக்கில் அண்ட் மிஸ்டர் ஹைட்",
        "author": "ராபர்ட் லூயிஸ் ஸ்டீவன்சன்",
        "blurb": "நல்ல மனம் கொண்ட ஒரு மருத்துவர் தன் சொத்து முழுவதையும் ஒரு கொடூரமான அந்நியருக்கு எழுதி வைத்திருக்கிறார். ஏன் என்று அவரது வழக்கறிஞர் அறிய விரும்புகிறார். ஒரே மாலையில் படிக்கக்கூடிய சிறிய, இருண்ட கதை."
      }
    },
    "aliases": [
      "Strange Case of Dr Jekyll and Mr Hyde",
      "Doctor Jekyll"
    ]
  },
  {
    "slug": "jungle-book",
    "gutenberg": 236,
    "year": 1894,
    "genres": [
      "adventure",
      "children",
      "india"
    ],
    "cover": {
      "kind": "cover",
      "year": 1894,
      "width": 620,
      "height": 960,
      "url": "https://archive.org/details/junglebook00kipl2"
    },
    "opening": "It was seven o’clock of a very warm evening in the Seeonee hills when Father Wolf woke up from his day’s rest",
    "art": {
      "title": "Tiger in a Tropical Storm (Surprised!)",
      "artist": "Henri Rousseau",
      "url": "https://commons.wikimedia.org/wiki/File:Surprised-Rousseau.jpg"
    },
    "text": {
      "en": {
        "title": "The Jungle Book",
        "author": "Rudyard Kipling",
        "blurb": "A boy raised by wolves in the hills of central India learns the law of the jungle, while Shere Khan the tiger waits for him to grow up."
      },
      "hi": {
        "title": "द जंगल बुक",
        "author": "रुडयार्ड किपलिंग",
        "blurb": "मध्य भारत की पहाड़ियों में भेड़ियों के बीच पला एक लड़का जंगल का क़ानून सीखता है, और बाघ शेर ख़ान उसके बड़े होने का इंतज़ार करता है।"
      },
      "mr": {
        "title": "द जंगल बुक",
        "author": "रुडयार्ड किपलिंग",
        "blurb": "मध्य भारतातल्या डोंगरांत लांडग्यांनी वाढवलेला एक मुलगा जंगलाचा कायदा शिकतो, आणि शेरखान वाघ तो मोठा होण्याची वाट पाहतो."
      },
      "ta": {
        "title": "தி ஜங்கிள் புக்",
        "author": "ருட்யார்ட் கிப்ளிங்",
        "blurb": "மத்திய இந்திய மலைகளில் ஓநாய்கள் வளர்த்த சிறுவன் காட்டின் சட்டத்தைக் கற்கிறான். அவன் வளர்வதற்காகப் புலி ஷேர் கான் காத்திருக்கிறது."
      }
    }
  },
  {
    "slug": "twenty-thousand-leagues",
    "gutenberg": 164,
    "year": 1870,
    "genres": [
      "scifi",
      "adventure"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1871,
      "width": 624,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Houghton_FC8_V5946_869ve_-_Verne,_frontispiece.jpg"
    },
    "opening": "The year 1866 was signalised by a remarkable incident, a mysterious and puzzling phenomenon, which doubtless no one has yet forgotten.",
    "art": {
      "title": "Discomedusae",
      "artist": "Ernst Haeckel",
      "url": "https://commons.wikimedia.org/wiki/File:Haeckel_Discomedusae_8.jpg"
    },
    "text": {
      "en": {
        "title": "Twenty Thousand Leagues under the Sea",
        "author": "Jules Verne",
        "blurb": "Three men fall into the sea and wake up inside a submarine. Captain Nemo will show them every wonder of the deep, but he will never let them leave."
      },
      "hi": {
        "title": "ट्वेंटी थाउज़ेंड लीग्स अंडर द सी",
        "author": "जूल वर्न",
        "blurb": "तीन आदमी समंदर में गिरते हैं और उनकी आँख एक पनडुब्बी में खुलती है। कैप्टन नेमो उन्हें गहराइयों का हर अजूबा दिखाएगा, पर कभी जाने नहीं देगा।"
      },
      "mr": {
        "title": "ट्वेंटी थाउजंड लीग्ज अंडर द सी",
        "author": "ज्यूल व्हर्न",
        "blurb": "तीन माणसं समुद्रात पडतात आणि एका पाणबुडीत शुद्धीवर येतात. कॅप्टन नेमो त्यांना समुद्रतळाचं प्रत्येक आश्चर्य दाखवेल, पण कधीच जाऊ देणार नाही."
      },
      "ta": {
        "title": "ட்வென்ட்டி தௌசண்ட் லீக்ஸ் அண்டர் த சீ",
        "author": "ஜூல்ஸ் வெர்ன்",
        "blurb": "கடலில் விழுந்த மூவர் ஒரு நீர்மூழ்கிக் கப்பலில் கண்விழிக்கிறார்கள். கேப்டன் நெமோ ஆழ்கடலின் எல்லா அதிசயங்களையும் காட்டுவார், ஆனால் ஒருபோதும் அவர்களை வெளியே விடமாட்டார்."
      }
    }
  },
  {
    "slug": "around-the-world",
    "gutenberg": 103,
    "year": 1872,
    "genres": [
      "adventure"
    ],
    "cover": {
      "kind": "cover",
      "year": 1873,
      "width": 658,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/103"
    },
    "opening": "Mr. Phileas Fogg lived, in 1872, at No. 7, Saville Row, Burlington Gardens, the house in which Sheridan died in 1814.",
    "art": {
      "title": "Rain, Steam and Speed",
      "artist": "J. M. W. Turner",
      "url": "https://commons.wikimedia.org/wiki/File:Rain_Steam_and_Speed_the_Great_Western_Railway.jpg"
    },
    "text": {
      "en": {
        "title": "Around the World in Eighty Days",
        "author": "Jules Verne",
        "blurb": "A man who is never late bets his fortune that he can circle the world in eighty days. Trains, ships, an elephant in India, and a detective right behind him."
      },
      "hi": {
        "title": "अराउंड द वर्ल्ड इन एटी डेज़",
        "author": "जूल वर्न",
        "blurb": "वक़्त का बेहद पाबंद एक आदमी अपनी दौलत दाँव पर लगाता है कि वह अस्सी दिन में दुनिया घूम लेगा। रेलगाड़ियाँ, जहाज़, हिंदुस्तान में एक हाथी, और पीछे-पीछे एक जासूस।"
      },
      "mr": {
        "title": "अराउंड द वर्ल्ड इन एटी डेज",
        "author": "ज्यूल व्हर्न",
        "blurb": "वेळेचा अतिशय पक्का असलेला एक माणूस ऐंशी दिवसांत जगाची फेरी मारायची पैज लावतो. आगगाड्या, जहाजं, भारतातला एक हत्ती, आणि मागावर असलेला एक गुप्तहेर."
      },
      "ta": {
        "title": "அரவுண்ட் தி வேர்ல்ட் இன் எய்ட்டி டேஸ்",
        "author": "ஜூல்ஸ் வெர்ன்",
        "blurb": "நேரம் தவறாத ஒருவர், எண்பது நாட்களில் உலகைச் சுற்றி வருவேன் என்று தன் செல்வத்தைப் பந்தயம் கட்டுகிறார். ரயில்கள், கப்பல்கள், இந்தியாவில் ஒரு யானை, பின்னாலேயே ஒரு துப்பறிவாளர்."
      }
    },
    "aliases": [
      "80 days",
      "Phileas Fogg"
    ]
  },
  {
    "slug": "time-machine",
    "gutenberg": 35,
    "year": 1895,
    "genres": [
      "scifi"
    ],
    "cover": {
      "kind": "cover",
      "year": 1895,
      "width": 622,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:The_Time_Machine_(Heinemann_text)_-_front_cover.jpg"
    },
    "opening": "The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us.",
    "art": {
      "title": "Starry Night Over the Rhône",
      "artist": "Vincent van Gogh",
      "url": "https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "The Time Machine",
        "author": "H. G. Wells",
        "blurb": "He travels to the year 802,701 and finds gentle people living in a garden. Then he notices that they are terrified of the dark."
      },
      "hi": {
        "title": "द टाइम मशीन",
        "author": "एच. जी. वेल्स",
        "blurb": "वह साल 802701 में पहुँचता है और बग़ीचे जैसी दुनिया में रहने वाले भोले-भाले लोगों से मिलता है। फिर उसका ध्यान जाता है कि वे सब अँधेरे से बेहद डरते हैं।"
      },
      "mr": {
        "title": "द टाइम मशीन",
        "author": "एच. जी. वेल्स",
        "blurb": "तो 802701 सालात पोहोचतो आणि बागेसारख्या जगात राहणारी साधीभोळी माणसं त्याला भेटतात. मग त्याच्या लक्षात येतं की ती सगळी अंधाराला प्रचंड घाबरतात."
      },
      "ta": {
        "title": "தி டைம் மெஷின்",
        "author": "எச். ஜி. வெல்ஸ்",
        "blurb": "அவர் 802701ஆம் ஆண்டுக்குச் சென்று, தோட்டம் போன்ற உலகில் வாழும் மென்மையான மனிதர்களைச் சந்திக்கிறார். பிறகுதான் கவனிக்கிறார், அவர்கள் இருளைக் கண்டு நடுங்குகிறார்கள்."
      }
    }
  },
  {
    "slug": "war-of-the-worlds",
    "gutenberg": 36,
    "year": 1898,
    "genres": [
      "scifi"
    ],
    "cover": {
      "kind": "cover",
      "year": 1898,
      "width": 624,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:The_War_of_the_Worlds_first_edition.jpg"
    },
    "opening": "No one would have believed in the last years of the nineteenth century that this world was being watched keenly and closely by intelligences greater than man’s",
    "art": {
      "title": "The Great Day of His Wrath",
      "artist": "John Martin",
      "url": "https://commons.wikimedia.org/wiki/File:John_Martin_-_The_Great_Day_of_His_Wrath_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "The War of the Worlds",
        "author": "H. G. Wells",
        "blurb": "Something lands in a quiet English field, and the lid begins to unscrew from the inside. The first great alien invasion story, and still the most frightening."
      },
      "hi": {
        "title": "द वॉर ऑफ़ द वर्ल्ड्स",
        "author": "एच. जी. वेल्स",
        "blurb": "इंग्लैंड के एक शांत मैदान में कुछ आकर गिरता है, और उसका ढक्कन अंदर से खुलने लगता है। एलियन हमले की पहली महान कहानी, और आज भी सबसे डरावनी।"
      },
      "mr": {
        "title": "द वॉर ऑफ द वर्ल्ड्स",
        "author": "एच. जी. वेल्स",
        "blurb": "इंग्लंडमधल्या एका शांत मैदानात काहीतरी येऊन पडतं, आणि त्याचं झाकण आतून उघडू लागतं. परग्रहवासीयांच्या हल्ल्याची पहिली महान कथा, आणि आजही सर्वांत भीतीदायक."
      },
      "ta": {
        "title": "தி வார் ஆஃப் தி வேர்ல்ட்ஸ்",
        "author": "எச். ஜி. வெல்ஸ்",
        "blurb": "இங்கிலாந்தின் அமைதியான வயலில் ஏதோ ஒன்று வந்து விழுகிறது. அதன் மூடி உள்ளிருந்து திறக்கத் தொடங்குகிறது. வேற்றுக்கிரகப் படையெடுப்பின் முதல் மாபெரும் கதை, இன்றும் மிகவும் பயமூட்டுவது."
      }
    }
  },
  {
    "slug": "invisible-man",
    "gutenberg": 5230,
    "year": 1897,
    "genres": [
      "scifi"
    ],
    "cover": {
      "kind": "cover",
      "year": 1897,
      "width": 628,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/5230"
    },
    "opening": "The stranger came early in February, one wintry day, through a biting wind and a driving snow",
    "art": {
      "title": "Interior with an Easel",
      "artist": "Vilhelm Hammershøi",
      "url": "https://commons.wikimedia.org/wiki/File:Vilhelm_hammershøi_interior_with_an_easel_bredgade_25).jpg"
    },
    "text": {
      "en": {
        "title": "The Invisible Man",
        "author": "H. G. Wells",
        "blurb": "A stranger wrapped in bandages takes a room at a village inn. Under the bandages there is nothing at all, and he is losing his temper."
      },
      "hi": {
        "title": "द इनविज़िबल मैन",
        "author": "एच. जी. वेल्स",
        "blurb": "पट्टियों में लिपटा एक अजनबी गाँव की सराय में कमरा लेता है। पट्टियों के नीचे कुछ भी नहीं है, और उसका ग़ुस्सा बढ़ता जा रहा है।"
      },
      "mr": {
        "title": "द इनव्हिजिबल मॅन",
        "author": "एच. जी. वेल्स",
        "blurb": "पट्ट्यांनी गुंडाळलेला एक अनोळखी माणूस गावातल्या खाणावळीत खोली घेतो. त्या पट्ट्यांखाली काहीच नाही, आणि त्याचा राग वाढत चाललाय."
      },
      "ta": {
        "title": "தி இன்விசிபிள் மேன்",
        "author": "எச். ஜி. வெல்ஸ்",
        "blurb": "உடல் முழுவதும் கட்டுப் போட்ட ஓர் அந்நியர் கிராமத்து விடுதியில் அறை எடுக்கிறார். அந்தக் கட்டுகளுக்குள் எதுவுமே இல்லை, அவரது கோபமும் கூடிக்கொண்டே போகிறது."
      }
    }
  },
  {
    "slug": "alice-in-wonderland",
    "gutenberg": 11,
    "year": 1865,
    "genres": [
      "children",
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1865,
      "width": 618,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Alice's_Adventures_in_Wonderland_cover_(1865).jpg"
    },
    "opening": "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do",
    "art": {
      "title": "A Mad Tea-Party",
      "artist": "Arthur Rackham",
      "url": "https://commons.wikimedia.org/wiki/File:Alice_in_Wonderland_by_Arthur_Rackham_-_08_-_A_Mad_Tea-Party.jpg"
    },
    "text": {
      "en": {
        "title": "Alice's Adventures in Wonderland",
        "author": "Lewis Carroll",
        "blurb": "Alice follows a rabbit in a waistcoat down a hole. Nothing makes sense after that, and it is wonderful."
      },
      "hi": {
        "title": "एलिस इन वंडरलैंड",
        "author": "लुईस कैरल",
        "blurb": "एलिस वास्कट पहने एक ख़रगोश के पीछे बिल में कूद जाती है। उसके बाद किसी बात का कोई मतलब नहीं रहता, और यही सबसे मज़ेदार है।"
      },
      "mr": {
        "title": "अ‍ॅलिस इन वंडरलँड",
        "author": "लुईस कॅरल",
        "blurb": "अ‍ॅलिस जाकीट घातलेल्या सशामागे बिळात उडी मारते. त्यानंतर कशालाच काही अर्थ उरत नाही, आणि तीच खरी गंमत आहे."
      },
      "ta": {
        "title": "ஆலிஸ் இன் வண்டர்லேண்ட்",
        "author": "லூயிஸ் கரோல்",
        "blurb": "கோட்டு அணிந்த முயலைத் தொடர்ந்து ஆலிஸ் ஒரு வளைக்குள் குதிக்கிறாள். அதன் பிறகு எதற்குமே அர்த்தம் இல்லை, அதுதான் அற்புதம்."
      }
    }
  },
  {
    "slug": "looking-glass",
    "gutenberg": 12,
    "year": 1871,
    "genres": [
      "children",
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1887,
      "width": 618,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/12"
    },
    "opening": "One thing was certain, that the white kitten had had nothing to do with it:—it was the black kitten’s fault entirely.",
    "art": {
      "title": "The Chess Game",
      "artist": "Sofonisba Anguissola",
      "url": "https://commons.wikimedia.org/wiki/File:The_Chess_Game_(Sofonisba_Anguissola)_1555_(4096x3236px).jpg"
    },
    "text": {
      "en": {
        "title": "Through the Looking-Glass",
        "author": "Lewis Carroll",
        "blurb": "Alice climbs through the mirror into a world laid out like a chessboard. Flowers argue, Humpty Dumpty explains poetry, and she means to become a queen."
      },
      "hi": {
        "title": "थ्रू द लुकिंग ग्लास",
        "author": "लुईस कैरल",
        "blurb": "एलिस आईने के पार एक ऐसी दुनिया में पहुँचती है जो शतरंज की बिसात जैसी है। फूल बहस करते हैं, हम्प्टी डम्प्टी कविता समझाता है, और एलिस को रानी बनना है।"
      },
      "mr": {
        "title": "थ्रू द लुकिंग ग्लास",
        "author": "लुईस कॅरल",
        "blurb": "अ‍ॅलिस आरशातून पलीकडे जाते आणि बुद्धिबळाच्या पटासारख्या जगात पोहोचते. फुलं वाद घालतात, हम्प्टी डम्प्टी कविता समजावतो, आणि अ‍ॅलिसला राणी व्हायचंय."
      },
      "ta": {
        "title": "த்ரூ தி லுக்கிங் கிளாஸ்",
        "author": "லூயிஸ் கரோல்",
        "blurb": "ஆலிஸ் கண்ணாடி வழியாக நுழைந்து, சதுரங்கப் பலகை போன்ற ஓர் உலகத்துக்குப் போகிறாள். பூக்கள் வாதாடுகின்றன, ஹம்ப்டி டம்ப்டி கவிதைக்கு விளக்கம் சொல்கிறார், ஆலிஸுக்கோ ராணியாக வேண்டும்."
      }
    },
    "aliases": [
      "Alice"
    ]
  },
  {
    "slug": "wizard-of-oz",
    "gutenberg": 55,
    "year": 1900,
    "genres": [
      "children",
      "adventure"
    ],
    "cover": {
      "kind": "cover",
      "year": 1900,
      "width": 740,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:The_Wonderful_Wizard_of_Oz_first_edition_cover.jpg"
    },
    "opening": "Dorothy lived in the midst of the great Kansas prairies, with Uncle Henry, who was a farmer, and Aunt Em, who was the farmer’s wife.",
    "art": {
      "title": "Wheat Field with Cypresses",
      "artist": "Vincent van Gogh",
      "url": "https://commons.wikimedia.org/wiki/File:Wheat-Field-with-Cypresses-(1889)-Vincent-van-Gogh-Met.jpg"
    },
    "text": {
      "en": {
        "title": "The Wonderful Wizard of Oz",
        "author": "L. Frank Baum",
        "blurb": "A cyclone drops Dorothy in a strange, bright land. To get home she needs a wizard, a yellow brick road and three very good friends."
      },
      "hi": {
        "title": "द वंडरफ़ुल विज़र्ड ऑफ़ ऑज़",
        "author": "एल. फ़्रैंक बॉम",
        "blurb": "एक बवंडर डोरोथी को अनोखी, रंगीन दुनिया में ला पटकता है। घर लौटने के लिए उसे चाहिए एक जादूगर, पीली ईंटों का रास्ता और तीन सच्चे दोस्त।"
      },
      "mr": {
        "title": "द वंडरफुल विझर्ड ऑफ ऑझ",
        "author": "एल. फ्रँक बॉम",
        "blurb": "एक चक्रीवादळ डोरोथीला एका अनोख्या, रंगीत जगात आणून टाकतं. घरी परतायला तिला हवा एक जादूगार, पिवळ्या विटांचा रस्ता आणि तीन जिवलग मित्र."
      },
      "ta": {
        "title": "தி வொண்டர்ஃபுல் விசார்ட் ஆஃப் ஆஸ்",
        "author": "எல். ஃபிராங்க் பாம்",
        "blurb": "சூறாவளி ஒன்று டோரதியை விசித்திரமான வண்ண உலகில் இறக்கிவிடுகிறது. வீடு திரும்ப அவளுக்கு ஒரு மந்திரவாதியும், மஞ்சள் செங்கல் பாதையும், மூன்று நல்ல நண்பர்களும் தேவை."
      }
    }
  },
  {
    "slug": "anne-of-green-gables",
    "gutenberg": 45,
    "year": 1908,
    "genres": [
      "children",
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1908,
      "width": 644,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Montgomery_Anne_of_Green_Gables.jpg"
    },
    "opening": "Mrs. Rachel Lynde lived just where the Avonlea main road dipped down into a little hollow",
    "art": {
      "title": "Poppy Field",
      "artist": "Claude Monet",
      "url": "https://commons.wikimedia.org/wiki/File:Monet,_Claude_-_Poppy_Field.jpg"
    },
    "text": {
      "en": {
        "title": "Anne of Green Gables",
        "author": "L. M. Montgomery",
        "blurb": "They asked the orphanage for a boy to help on the farm. They got Anne, who talks without stopping, breaks a slate over a boy's head and changes everyone."
      },
      "hi": {
        "title": "ऐन ऑफ़ ग्रीन गेबल्स",
        "author": "एल. एम. मॉन्टगोमरी",
        "blurb": "उन्होंने अनाथालय से खेत में मदद के लिए एक लड़का माँगा था। आ गई ऐन, जो बिना रुके बोलती है, एक लड़के के सिर पर स्लेट तोड़ देती है और सबको बदल देती है।"
      },
      "mr": {
        "title": "अ‍ॅन ऑफ ग्रीन गेबल्स",
        "author": "एल. एम. माँटगोमेरी",
        "blurb": "त्यांनी अनाथाश्रमातून शेतावर मदतीसाठी मुलगा मागितला होता. आली अ‍ॅन, जी न थांबता बोलते, एका मुलाच्या डोक्यावर पाटी फोडते आणि सगळ्यांना बदलून टाकते."
      },
      "ta": {
        "title": "ஆன் ஆஃப் கிரீன் கேபிள்ஸ்",
        "author": "எல். எம். மாண்ட்கோமரி",
        "blurb": "பண்ணை வேலைக்கு ஒரு பையனைக் கேட்டார்கள். வந்ததோ ஆன். நிறுத்தாமல் பேசுகிறாள், ஒரு பையனின் தலையில் சிலேட்டை உடைக்கிறாள், எல்லோரையும் மாற்றிவிடுகிறாள்."
      }
    }
  },
  {
    "slug": "secret-garden",
    "gutenberg": 113,
    "year": 1911,
    "genres": [
      "children",
      "classics"
    ],
    "cover": {
      "kind": "cover",
      "year": 1911,
      "width": 646,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Houghton_AC85_B9345_911s_-_Secret_Garden,_1911_-_cover.jpg"
    },
    "opening": "When Mary Lennox was sent to Misselthwaite Manor to live with her uncle everybody said she was the most disagreeable-looking child ever seen.",
    "art": {
      "title": "Beech Grove I",
      "artist": "Gustav Klimt",
      "url": "https://commons.wikimedia.org/wiki/File:Gustav_Klimt_008.jpg"
    },
    "text": {
      "en": {
        "title": "The Secret Garden",
        "author": "Frances Hodgson Burnett",
        "blurb": "A lonely girl from India finds a key, a hidden door and a garden nobody has entered for ten years. As it comes back to life, so does she."
      },
      "hi": {
        "title": "द सीक्रेट गार्डन",
        "author": "फ़्रांसिस हॉजसन बर्नेट",
        "blurb": "भारत से आई एक अकेली लड़की को एक चाबी, एक छिपा दरवाज़ा और दस साल से बंद बग़ीचा मिलता है। बग़ीचे के साथ वह ख़ुद भी फिर से खिल उठती है।"
      },
      "mr": {
        "title": "द सीक्रेट गार्डन",
        "author": "फ्रान्सिस हॉजसन बर्नेट",
        "blurb": "भारतातून आलेल्या एका एकाकी मुलीला एक किल्ली, एक लपलेलं दार आणि दहा वर्षं बंद असलेली बाग सापडते. बागेसोबत तीही पुन्हा फुलते."
      },
      "ta": {
        "title": "தி சீக்ரெட் கார்டன்",
        "author": "ஃபிரான்சஸ் ஹாட்ஜ்சன் பர்னெட்",
        "blurb": "இந்தியாவிலிருந்து வந்த தனிமையான சிறுமி ஒரு சாவியையும், மறைந்த கதவையும், பத்து ஆண்டுகளாக யாரும் நுழையாத தோட்டத்தையும் கண்டுபிடிக்கிறாள். தோட்டத்தோடு அவளும் மீண்டும் மலர்கிறாள்."
      }
    }
  },
  {
    "slug": "shakuntala",
    "gutenberg": 16659,
    "year": null,
    "genres": [
      "india",
      "poetry",
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1875,
      "width": 566,
      "height": 960,
      "url": "https://archive.org/details/sacontalaorfatal00kali"
    },
    "opening": "Your Majesty, I see you hunt the spotted deer With shafts to end his race, As though God Shiva should appear In his immortal chase.",
    "art": {
      "title": "Shakuntala Lost in Thoughts",
      "artist": "Raja Ravi Varma",
      "url": "https://commons.wikimedia.org/wiki/File:Raja_Ravi_Varma,_Shakuntala_lost_in_thoughts_(1901).jpg"
    },
    "text": {
      "en": {
        "title": "Shakuntala",
        "author": "Kalidasa",
        "blurb": "A king falls in love in a forest, then a curse makes him forget her completely. Only a lost ring can bring back his memory. India's most loved play."
      },
      "hi": {
        "title": "शकुंतला",
        "author": "कालिदास",
        "blurb": "एक राजा को वन में प्यार होता है, फिर एक शाप उसे सब कुछ भुला देता है। उसकी याद अब बस एक खोई हुई अँगूठी ही लौटा सकती है। भारत का सबसे प्रिय नाटक।"
      },
      "mr": {
        "title": "शकुंतला",
        "author": "कालिदास",
        "blurb": "एका राजाला वनात प्रेम होतं, मग एका शापामुळे तो तिला पूर्ण विसरतो. त्याची आठवण आता फक्त एक हरवलेली अंगठीच परत आणू शकते. भारताचं सर्वांत लाडकं नाटक."
      },
      "ta": {
        "title": "சகுந்தலா",
        "author": "காளிதாசர்",
        "blurb": "காட்டில் காதல் கொண்ட அரசன், ஒரு சாபத்தால் அவளை முழுவதும் மறந்துவிடுகிறான். தொலைந்த மோதிரம் ஒன்றே நினைவைத் திரும்பக் கொண்டுவர முடியும். இந்தியா மிகவும் நேசிக்கும் நாடகம்."
      }
    }
  },
  {
    "slug": "ramayana",
    "gutenberg": 24869,
    "year": 1870,
    "genres": [
      "india",
      "poetry"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1895,
      "width": 570,
      "height": 960,
      "url": "https://archive.org/details/ramayanofvlm00valmrich"
    },
    "opening": "To sainted Nárad, prince of those Whose lore in words of wisdom flows.",
    "art": {
      "title": "Jatayu Vadha",
      "artist": "Raja Ravi Varma",
      "url": "https://commons.wikimedia.org/wiki/File:Raja_Ravi_Varma,_Jatayu_vadha,_1906.jpg"
    },
    "text": {
      "en": {
        "title": "The Ramayana",
        "author": "Valmiki",
        "blurb": "A prince sent into exile, a stolen queen, and an army that builds a bridge across the sea. One of the oldest and best-loved stories in the world, in English verse."
      },
      "hi": {
        "title": "रामायण",
        "author": "वाल्मीकि",
        "blurb": "वनवास पर भेजा गया राजकुमार, हर ली गई रानी, और समंदर पर पुल बनाने वाली सेना। दुनिया की सबसे पुरानी और प्यारी कहानियों में से एक, अंग्रेज़ी कविता में।"
      },
      "mr": {
        "title": "रामायण",
        "author": "वाल्मीकी",
        "blurb": "वनवासात पाठवलेला राजपुत्र, हरण झालेली राणी, आणि समुद्रावर सेतू बांधणारी सेना. जगातल्या सर्वांत जुन्या आणि लाडक्या कथांपैकी एक, इंग्रजी काव्यात."
      },
      "ta": {
        "title": "ராமாயணம்",
        "author": "வால்மீகி",
        "blurb": "வனவாசம் அனுப்பப்பட்ட இளவரசன், கவர்ந்து செல்லப்பட்ட அரசி, கடல்மீது பாலம் கட்டும் படை. உலகின் மிகப் பழமையான, மிகவும் நேசிக்கப்படும் கதைகளில் ஒன்று, ஆங்கிலக் கவிதையில்."
      }
    },
    "aliases": [
      "Ramayan"
    ]
  },
  {
    "slug": "hungry-stones",
    "gutenberg": 2518,
    "year": 1916,
    "genres": [
      "india",
      "mystery"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1916,
      "width": 578,
      "height": 960,
      "url": "https://archive.org/details/hungrystonesothe00tagoiala"
    },
    "opening": "My kinsman and myself were returning to Calcutta from our Puja trip when we met the man in a train.",
    "art": {
      "title": "Indian Prince, Palace of Agra",
      "artist": "Edwin Lord Weeks",
      "url": "https://commons.wikimedia.org/wiki/File:Edwin_Lord_Weeks_-_Indian_Prince,_Palace_of_Agra_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "The Hungry Stones",
        "author": "Rabindranath Tagore",
        "blurb": "A tax collector sleeps in an empty marble palace, and every night its long-dead court comes back for him. Thirteen short stories, perfect for one a day."
      },
      "hi": {
        "title": "क्षुधित पाषाण",
        "author": "रवींद्रनाथ ठाकुर",
        "blurb": "एक कर वसूलने वाला अफ़सर संगमरमर के सूने महल में सोता है, और हर रात वहाँ बरसों पुराना शाही दरबार उसके लिए फिर जी उठता है। छोटी कहानियाँ, रोज़ एक के लिए बिल्कुल सही।"
      },
      "mr": {
        "title": "क्षुधित पाषाण",
        "author": "रवींद्रनाथ टागोर",
        "blurb": "एक करवसुली अधिकारी संगमरवरी ओसाड महालात झोपतो, आणि दर रात्री तिथला जुना राजदरबार त्याच्यासाठी पुन्हा जिवंत होतो. छोट्या कथा, रोज एक वाचायला अगदी योग्य."
      },
      "ta": {
        "title": "பசித்த கற்கள்",
        "author": "ரவீந்திரநாத் தாகூர்",
        "blurb": "வரி அதிகாரி ஒருவர் வெறிச்சோடிய பளிங்கு அரண்மனையில் தங்குகிறார். ஒவ்வோர் இரவும் என்றோ இறந்த அரசவை அவருக்காகத் திரும்பி வருகிறது. தினம் ஒன்றாகப் படிக்க ஏற்ற சிறுகதைகள்."
      }
    },
    "aliases": [
      "टैगोर",
      "टागोर",
      "रविंद्रनाथ"
    ]
  },
  {
    "slug": "home-and-the-world",
    "gutenberg": 7166,
    "year": 1916,
    "genres": [
      "india",
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1919,
      "width": 578,
      "height": 960,
      "url": "https://archive.org/details/homeworld00tago"
    },
    "opening": "Mother, today there comes back to mind the vermilion mark",
    "art": {
      "title": "There Comes Papa",
      "artist": "Raja Ravi Varma",
      "url": "https://commons.wikimedia.org/wiki/File:Raja_Ravi_Varma,_There_Comes_Papa_(1893).jpg"
    },
    "text": {
      "en": {
        "title": "The Home and the World",
        "author": "Rabindranath Tagore",
        "blurb": "Bimala steps out of her sheltered home and meets a fiery leader who is nothing like her gentle husband. A love story in the middle of a revolution."
      },
      "hi": {
        "title": "घरे-बाइरे",
        "author": "रवींद्रनाथ ठाकुर",
        "blurb": "बिमला घर की चौखट से बाहर क़दम रखती है और एक जोशीले नेता से मिलती है, जो उसके शांत पति से बिल्कुल अलग है। आंदोलन के बीच एक प्रेम कहानी।"
      },
      "mr": {
        "title": "घरे बाइरे",
        "author": "रवींद्रनाथ टागोर",
        "blurb": "बिमला घराचा उंबरठा ओलांडते आणि एका तडफदार नेत्याला भेटते, जो तिच्या शांत नवऱ्यापेक्षा अगदी वेगळा आहे. चळवळीच्या धामधुमीतली एक प्रेमकथा."
      },
      "ta": {
        "title": "வீடும் உலகமும்",
        "author": "ரவீந்திரநாத் தாகூர்",
        "blurb": "வீட்டின் பாதுகாப்பிலிருந்து வெளியே வரும் பிமலா, தன் மென்மையான கணவருக்கு முற்றிலும் மாறான ஓர் ஆவேசத் தலைவரைச் சந்திக்கிறாள். புரட்சியின் நடுவே ஒரு காதல் கதை."
      }
    },
    "aliases": [
      "टैगोर",
      "टागोर",
      "रविंद्रनाथ"
    ]
  },
  {
    "slug": "gitanjali",
    "gutenberg": 7164,
    "year": 1912,
    "genres": [
      "poetry",
      "india"
    ],
    "cover": {
      "kind": "cover",
      "year": 1915,
      "width": 588,
      "height": 960,
      "url": "https://archive.org/details/gitanjali00unse"
    },
    "opening": "Thou hast made me endless, such is thy pleasure.",
    "art": {
      "title": "Water Lilies",
      "artist": "Claude Monet",
      "url": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Water_Lilies_-_1906,_Ryerson.jpg"
    },
    "text": {
      "en": {
        "title": "Gitanjali",
        "author": "Rabindranath Tagore",
        "blurb": "One hundred and three small poems, like letters to someone you love and cannot see. The book that won Tagore the Nobel Prize."
      },
      "hi": {
        "title": "गीतांजलि",
        "author": "रवींद्रनाथ ठाकुर",
        "blurb": "एक सौ तीन छोटी कविताएँ, जैसे किसी ऐसे प्रिय के नाम चिट्ठियाँ जिसे आप देख नहीं सकते। वह किताब जिसने टैगोर को नोबेल पुरस्कार दिलाया।"
      },
      "mr": {
        "title": "गीतांजली",
        "author": "रवींद्रनाथ टागोर",
        "blurb": "एकशे तीन छोट्या कविता, जणू न दिसणाऱ्या प्रिय व्यक्तीला लिहिलेली पत्रं. टागोरांना नोबेल पुरस्कार मिळवून देणारं पुस्तक."
      },
      "ta": {
        "title": "கீதாஞ்சலி",
        "author": "ரவீந்திரநாத் தாகூர்",
        "blurb": "நூற்று மூன்று சிறு கவிதைகள், காண முடியாத அன்புக்குரியவருக்கு எழுதிய கடிதங்கள் போல. தாகூருக்கு நோபல் பரிசு பெற்றுத் தந்த நூல்."
      }
    },
    "aliases": [
      "टैगोर",
      "टागोर",
      "रविंद्रनाथ"
    ]
  },
  {
    "slug": "the-prophet",
    "gutenberg": 58585,
    "year": 1923,
    "genres": [
      "poetry"
    ],
    "cover": {
      "kind": "cover",
      "year": 1923,
      "width": 628,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/58585"
    },
    "opening": "Almustafa, the chosen and the beloved, who was a dawn unto his own day, had waited twelve years in the city of Orphalese for his ship",
    "art": {
      "title": "The Monk by the Sea",
      "artist": "Caspar David Friedrich",
      "url": "https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Der_M%C3%B6nch_am_Meer_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "The Prophet",
        "author": "Kahlil Gibran",
        "blurb": "Before he sails home, a wise man answers the questions of a whole city: on love, work, children, sorrow and joy. A small book people keep for life."
      },
      "hi": {
        "title": "द प्रॉफ़ेट",
        "author": "ख़लील जिब्रान",
        "blurb": "घर लौटने से पहले एक ज्ञानी पूरे शहर के सवालों के जवाब देता है: प्रेम, काम, बच्चे, दुख और ख़ुशी पर। एक छोटी किताब जिसे लोग उम्र भर साथ रखते हैं।"
      },
      "mr": {
        "title": "द प्रॉफेट",
        "author": "खलील जिब्रान",
        "blurb": "घरी परतण्याआधी एक ज्ञानी माणूस संपूर्ण शहराच्या प्रश्नांची उत्तरं देतो: प्रेम, काम, मुलं, दुःख आणि आनंद यांवर. लोक आयुष्यभर जपतात असं छोटं पुस्तक."
      },
      "ta": {
        "title": "தி ப்ராஃபெட்",
        "author": "கலீல் ஜிப்ரான்",
        "blurb": "தாயகம் திரும்பும் முன், ஞானி ஒருவர் ஒரு நகரமே கேட்கும் கேள்விகளுக்குப் பதில் சொல்கிறார்: அன்பு, உழைப்பு, குழந்தைகள், துயரம், மகிழ்ச்சி. வாழ்நாள் முழுதும் வைத்திருக்கும் சிறு நூல்."
      }
    }
  },
  {
    "slug": "kim",
    "gutenberg": 2226,
    "year": 1901,
    "genres": [
      "india",
      "adventure"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1901,
      "width": 601,
      "height": 960,
      "url": "https://commons.wikimedia.org/wiki/File:Kipling_-_Kim,_1901.djvu"
    },
    "opening": "He sat, in defiance of municipal orders, astride the gun Zam Zammah on her brick platform opposite the old Ajaib-Gher—the Wonder House, as the natives call the Lahore Museum.",
    "art": {
      "title": "An Open-Air Restaurant, Lahore",
      "artist": "Edwin Lord Weeks",
      "url": "https://commons.wikimedia.org/wiki/File:Weeks_Edwin_Lord_An_Open-Air_Restaurant_Lahore.jpg"
    },
    "text": {
      "en": {
        "title": "Kim",
        "author": "Rudyard Kipling",
        "blurb": "A street boy from Lahore walks the Grand Trunk Road with an old lama who is looking for a holy river. Along the way, spies notice how clever he is."
      },
      "hi": {
        "title": "किम",
        "author": "रुडयार्ड किपलिंग",
        "blurb": "लाहौर की गलियों का एक लड़का, पवित्र नदी ढूँढते एक बूढ़े लामा के साथ ग्रैंड ट्रंक रोड पर निकल पड़ता है। रास्ते में जासूसों की नज़र उसकी चतुराई पर पड़ जाती है।"
      },
      "mr": {
        "title": "किम",
        "author": "रुडयार्ड किपलिंग",
        "blurb": "लाहोरच्या गल्ल्यांमधला एक मुलगा पवित्र नदी शोधणाऱ्या म्हाताऱ्या लामासोबत ग्रँड ट्रंक रोडवर निघतो. वाटेत त्याची हुशारी हेरांच्या नजरेत भरते."
      },
      "ta": {
        "title": "கிம்",
        "author": "ருட்யார்ட் கிப்ளிங்",
        "blurb": "லாகூர் தெருக்களில் வளர்ந்த ஒரு சிறுவன், புனித நதியைத் தேடும் முதிய லாமாவுடன் நெடுஞ்சாலையில் நடக்கிறான். வழியில் அவன் சாமர்த்தியம் உளவாளிகளின் கண்ணில் படுகிறது."
      }
    }
  },
  {
    "slug": "indian-fairy-tales",
    "gutenberg": 7128,
    "year": 1892,
    "genres": [
      "india",
      "children"
    ],
    "cover": {
      "kind": "cover",
      "year": 1892,
      "width": 655,
      "height": 960,
      "url": "https://archive.org/details/indianfairytales00jaco"
    },
    "opening": "The Bodhisatta was at one time born in the region of Himavanta as a white crane; now Brahmadatta was at that time reigning in Benares.",
    "art": {
      "title": "Princess Damayanti Talking with the Royal Swan",
      "artist": "Raja Ravi Varma",
      "url": "https://commons.wikimedia.org/wiki/File:Ravi_Varma-Princess_Damayanthi_talking_with_Royal_Swan_about_Nala.jpg"
    },
    "text": {
      "en": {
        "title": "Indian Fairy Tales",
        "author": "Joseph Jacobs",
        "blurb": "A talking tortoise, a magic fiddle, a tiger who forgets to say thank you. Twenty-nine stories that Indian grandmothers have told for hundreds of years."
      },
      "hi": {
        "title": "इंडियन फ़ेयरी टेल्स",
        "author": "जोसेफ़ जेकब्स",
        "blurb": "बातूनी कछुआ, जादुई सारंगी, और एहसान भूल जाने वाला बाघ। उनतीस कहानियाँ, जो हमारी दादी-नानी सदियों से सुनाती आई हैं।"
      },
      "mr": {
        "title": "इंडियन फेअरी टेल्स",
        "author": "जोसेफ जेकब्स",
        "blurb": "बडबडं कासव, जादूची सारंगी आणि उपकार विसरणारा वाघ. आपल्या आजी शेकडो वर्षं सांगत आलेल्या एकोणतीस गोष्टी."
      },
      "ta": {
        "title": "இந்தியன் ஃபேரி டேல்ஸ்",
        "author": "ஜோசப் ஜேக்கப்ஸ்",
        "blurb": "வாயாடி ஆமை, மந்திர வாத்தியம், நன்றி மறந்த புலி. நம் பாட்டிகள் பல நூறு ஆண்டுகளாகச் சொல்லிவரும் இருபத்தொன்பது கதைகள்."
      }
    },
    "aliases": [
      "Panchatantra",
      "Jataka",
      "folk tales"
    ]
  },
  {
    "slug": "twenty-two-goblins",
    "gutenberg": 2290,
    "year": 1917,
    "genres": [
      "india",
      "mystery"
    ],
    "cover": {
      "kind": "cover",
      "year": 1917,
      "width": 668,
      "height": 960,
      "url": "https://archive.org/details/twentytwogoblins00ryde"
    },
    "opening": "On the bank of the Godavari River is a kingdom called the Abiding Kingdom.",
    "art": {
      "title": "Two Men Contemplating the Moon",
      "artist": "Caspar David Friedrich",
      "url": "https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Zwei_M%C3%A4nner_in_Betrachtung_des_Mondes.jpg"
    },
    "text": {
      "en": {
        "title": "Twenty-Two Goblins",
        "author": "Arthur W. Ryder",
        "blurb": "Night after night a king carries a body through a burning ground, and the goblin inside it tells him riddles. You may know them as the tales of Vikram and Betal."
      },
      "hi": {
        "title": "ट्वेंटी-टू गॉब्लिंस",
        "author": "आर्थर राइडर",
        "blurb": "एक राजा रात में श्मशान से शव उठाकर चलता है, और उसमें बैठा बेताल उसे पहेलियों भरी कहानियाँ सुनाता है। जी हाँ, वही विक्रम और बेताल।"
      },
      "mr": {
        "title": "ट्वेंटी-टू गॉब्लिन्स",
        "author": "आर्थर रायडर",
        "blurb": "एक राजा रात्री स्मशानातून प्रेत खांद्यावर घेऊन निघतो, आणि त्यातला वेताळ त्याला कोड्यांच्या गोष्टी सांगतो. हो, तेच विक्रम आणि वेताळ."
      },
      "ta": {
        "title": "ட்வென்டி-டூ காப்ளின்ஸ்",
        "author": "ஆர்தர் ரைடர்",
        "blurb": "ஓர் அரசன் இரவில் சுடுகாட்டிலிருந்து ஓர் உடலைச் சுமந்து செல்கிறான். அதற்குள் இருக்கும் வேதாளம் புதிர்க் கதைகள் சொல்கிறது. ஆம், அதே விக்ரமாதித்தனும் வேதாளமும்தான்."
      }
    },
    "aliases": [
      "Vikram Betal",
      "Vikram and Vetal",
      "Vikram aur Betaal",
      "Baital Pachisi",
      "विक्रम बेताल",
      "विक्रम वेताळ",
      "வேதாளம்"
    ]
  },
  {
    "slug": "golden-threshold",
    "gutenberg": 680,
    "year": 1905,
    "genres": [
      "poetry",
      "india"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1916,
      "width": 588,
      "height": 960,
      "url": "https://archive.org/details/goldenthreshold00naidiala"
    },
    "opening": "Lightly, O lightly we bear her along, She sways like a flower in the wind of our song; She skims like a bird on the foam of a stream, She floats like a laugh from the lips of a dream.",
    "art": {
      "title": "Lady Playing the Swarbat",
      "artist": "Raja Ravi Varma",
      "url": "https://commons.wikimedia.org/wiki/File:Ravi_Varma-Lady_playing_the_swarbat.jpg"
    },
    "text": {
      "en": {
        "title": "The Golden Threshold",
        "author": "Sarojini Naidu",
        "blurb": "Palanquin bearers, songs in praise of henna, nightfall over Hyderabad. The first poems of the woman India came to call its nightingale."
      },
      "hi": {
        "title": "द गोल्डन थ्रेशोल्ड",
        "author": "सरोजिनी नायडू",
        "blurb": "पालकी उठाते कहार, मेहंदी के गीत, और शाम के हैदराबाद की रौनक। भारत कोकिला की कविताओं की पहली किताब।"
      },
      "mr": {
        "title": "द गोल्डन थ्रेशोल्ड",
        "author": "सरोजिनी नायडू",
        "blurb": "पालखीचे भोई, मेंदीची गाणी आणि संध्याकाळचं हैदराबाद. भारत कोकिळेच्या कवितांचं पहिलं पुस्तक."
      },
      "ta": {
        "title": "த கோல்டன் த்ரெஷோல்ட்",
        "author": "சரோஜினி நாயுடு",
        "blurb": "பல்லக்குத் தூக்குவோர், மருதாணிப் பாடல்கள், அந்திநேர ஹைதராபாத். இந்தியாவின் கவிக்குயில் எழுதிய முதல் கவிதைத் தொகுப்பு."
      }
    }
  },
  {
    "slug": "crescent-moon",
    "gutenberg": 6520,
    "year": 1913,
    "genres": [
      "poetry",
      "children",
      "india"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1913,
      "width": 594,
      "height": 960,
      "url": "https://archive.org/details/crescentmoonchil01tago"
    },
    "opening": "I PACED alone on the road across the field while the sunset was hiding its last gold like a miser.",
    "art": {
      "title": "Yashoda with Krishna",
      "artist": "Raja Ravi Varma",
      "url": "https://commons.wikimedia.org/wiki/File:Yashoda_with_Krishna,_Raja_Ravi_Varma.jpg"
    },
    "text": {
      "en": {
        "title": "The Crescent Moon",
        "author": "Rabindranath Tagore",
        "blurb": "Paper boats, clouds that ask you to play, a child asking where he came from. Tagore writes about childhood as if he never left it."
      },
      "hi": {
        "title": "द क्रेसेंट मून",
        "author": "रवींद्रनाथ ठाकुर",
        "blurb": "काग़ज़ की नावें, खेलने बुलाते बादल, और माँ से पूछता बच्चा कि मैं कहाँ से आया। बचपन की कविताएँ, जैसे ठाकुर कभी बड़े हुए ही न हों।"
      },
      "mr": {
        "title": "द क्रेसेंट मून",
        "author": "रवींद्रनाथ टागोर",
        "blurb": "कागदाच्या होड्या, खेळायला बोलावणारे ढग, आणि मी कुठून आलो असं आईला विचारणारं मूल. बालपणाच्या कविता, जणू टागोर कधी मोठे झालेच नाहीत."
      },
      "ta": {
        "title": "த க்ரெசன்ட் மூன்",
        "author": "ரவீந்திரநாத் தாகூர்",
        "blurb": "காகிதக் கப்பல்கள், விளையாட அழைக்கும் மேகங்கள், நான் எங்கிருந்து வந்தேன் என்று அம்மாவிடம் கேட்கும் குழந்தை. குழந்தைப் பருவத்தைப் பற்றிய தாகூரின் கவிதைகள்."
      }
    },
    "aliases": [
      "Shishu"
    ]
  },
  {
    "slug": "little-women",
    "gutenberg": 37106,
    "year": 1868,
    "genres": [
      "classics",
      "children"
    ],
    "cover": {
      "kind": "cover",
      "year": 1896,
      "width": 320,
      "height": 469,
      "url": "https://www.gutenberg.org/ebooks/37106"
    },
    "opening": "\"Christmas won't be Christmas without any presents,\" grumbled Jo, lying on the rug.",
    "art": {
      "title": "The Daughters of Edward Darley Boit",
      "artist": "John Singer Sargent",
      "url": "https://commons.wikimedia.org/wiki/File:John_Singer_Sargent_001.jpg"
    },
    "text": {
      "en": {
        "title": "Little Women",
        "author": "Louisa May Alcott",
        "blurb": "Meg, Jo, Beth and Amy have little money, a father away at war, and each other. Four sisters grow up, quarrel, dream and find out what they want."
      },
      "hi": {
        "title": "लिटिल वीमेन",
        "author": "लुइसा मे अल्कॉट",
        "blurb": "मेग, जो, बेथ और एमी के पास पैसे कम हैं, पिता जंग पर हैं, पर वे एक-दूसरे के साथ हैं। चार बहनों के लड़ने-झगड़ने, सपने देखने और बड़े होने की कहानी।"
      },
      "mr": {
        "title": "लिटल विमेन",
        "author": "लुइसा मे अल्कॉट",
        "blurb": "मेग, जो, बेथ आणि एमीकडे पैसे कमी आहेत, वडील युद्धावर आहेत, पण त्या एकमेकींसोबत आहेत. चार बहिणींच्या भांडणांची, स्वप्नांची आणि मोठं होण्याची गोष्ट."
      },
      "ta": {
        "title": "லிட்டில் விமன்",
        "author": "லூயிசா மே ஆல்காட்",
        "blurb": "மெக், ஜோ, பெத், ஏமி. பணம் குறைவு, அப்பா போரில் இருக்கிறார், ஆனால் நால்வரும் ஒன்றாக இருக்கிறார்கள். சண்டையும் கனவுகளுமாக வளரும் நான்கு சகோதரிகளின் கதை."
      }
    }
  },
  {
    "slug": "tom-sawyer",
    "gutenberg": 74,
    "year": 1876,
    "genres": [
      "children",
      "adventure"
    ],
    "cover": {
      "kind": "cover",
      "year": 1876,
      "width": 752,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/74"
    },
    "opening": "“Tom!” No answer. “TOM!” No answer.",
    "art": {
      "title": "Snap the Whip",
      "artist": "Winslow Homer",
      "url": "https://commons.wikimedia.org/wiki/File:Winslow_Homer_-_Snap_the_Whip_(Butler_Institute_of_American_Art).jpg"
    },
    "text": {
      "en": {
        "title": "The Adventures of Tom Sawyer",
        "author": "Mark Twain",
        "blurb": "Tom would rather do anything than school. Then he and Huck Finn sneak into a graveyard at midnight, and see something they were never meant to see."
      },
      "hi": {
        "title": "द एडवेंचर्स ऑफ़ टॉम सॉयर",
        "author": "मार्क ट्वेन",
        "blurb": "स्कूल से बचने के लिए टॉम कुछ भी कर सकता है। फिर एक आधी रात वह और हक फ़िन क़ब्रिस्तान जाते हैं, और वह देख लेते हैं जो उन्हें नहीं देखना था।"
      },
      "mr": {
        "title": "द अ‍ॅडव्हेंचर्स ऑफ टॉम सॉयर",
        "author": "मार्क ट्वेन",
        "blurb": "शाळा चुकवण्यासाठी टॉम काहीही करू शकतो. मग एका मध्यरात्री तो आणि हक फिन कब्रस्तानात जातात, आणि जे पाहायला नको होतं तेच पाहतात."
      },
      "ta": {
        "title": "தி அட்வென்ச்சர்ஸ் ஆஃப் டாம் சாயர்",
        "author": "மார்க் ட்வைன்",
        "blurb": "பள்ளிக்குப் போகாமலிருக்க டாம் என்ன வேண்டுமானாலும் செய்வான். ஒரு நள்ளிரவில் அவனும் ஹக் ஃபின்னும் கல்லறைக்குப் போய், பார்க்கக் கூடாத ஒன்றைப் பார்த்துவிடுகிறார்கள்."
      }
    },
    "aliases": [
      "Huckleberry Finn"
    ]
  },
  {
    "slug": "peter-pan",
    "gutenberg": 16,
    "year": 1911,
    "genres": [
      "children",
      "adventure"
    ],
    "cover": {
      "kind": "cover",
      "year": 1911,
      "width": 685,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/16"
    },
    "opening": "All children, except one, grow up.",
    "art": {
      "title": "Carnation, Lily, Lily, Rose",
      "artist": "John Singer Sargent",
      "url": "https://commons.wikimedia.org/wiki/File:John_Singer_Sargent_-_Carnation,_Lily,_Lily,_Rose_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "Peter Pan",
        "author": "J. M. Barrie",
        "blurb": "A boy who will not grow up flies in through the nursery window, looking for his shadow. By morning Wendy and her brothers are on their way to the Neverland."
      },
      "hi": {
        "title": "पीटर पैन",
        "author": "जे. एम. बैरी",
        "blurb": "एक लड़का जो कभी बड़ा नहीं होना चाहता, अपनी परछाईं ढूँढता हुआ खिड़की से उड़कर अंदर आ जाता है। फिर वेंडी और उसके भाई उड़ चलते हैं नेवरलैंड।"
      },
      "mr": {
        "title": "पीटर पॅन",
        "author": "जे. एम. बॅरी",
        "blurb": "कधीच मोठं व्हायचं नसलेला एक मुलगा आपली सावली शोधत खिडकीतून उडत आत येतो. मग वेंडी आणि तिचे भाऊ नेव्हरलँडकडे उडत निघतात."
      },
      "ta": {
        "title": "பீட்டர் பேன்",
        "author": "ஜே. எம். பேரி",
        "blurb": "வளரவே விரும்பாத ஒரு சிறுவன், தன் நிழலைத் தேடி ஜன்னல் வழியாகப் பறந்து வருகிறான். பிறகு வெண்டியும் அவள் தம்பிகளும் நெவர்லேண்டுக்குப் பறக்கிறார்கள்."
      }
    },
    "aliases": [
      "Peter and Wendy"
    ]
  },
  {
    "slug": "moonstone",
    "gutenberg": 155,
    "year": 1868,
    "genres": [
      "mystery",
      "classics"
    ],
    "cover": {
      "kind": "titlePage",
      "year": 1868,
      "width": 569,
      "height": 960,
      "url": "https://archive.org/details/moonstoneromance01coll"
    },
    "opening": "I address these lines—written in India—to my relatives in England.",
    "art": {
      "title": "Moonlight Scene near Leeds",
      "artist": "John Atkinson Grimshaw",
      "url": "https://commons.wikimedia.org/wiki/File:John_Atkinson_Grimshaw_(1836-1893)_-_Moonlight_Scene_near_Leeds_-_1983.396_-_Kirklees_Museums_and_Galleries.jpg"
    },
    "text": {
      "en": {
        "title": "The Moonstone",
        "author": "Wilkie Collins",
        "blurb": "A yellow diamond, stolen long ago from an Indian temple, vanishes on the night of Rachel’s birthday. Everyone in the house tells the story, and nobody tells all of it."
      },
      "hi": {
        "title": "द मूनस्टोन",
        "author": "विल्की कॉलिंस",
        "blurb": "भारत के एक मंदिर से बरसों पहले चुराया गया पीला हीरा, रेचल के जन्मदिन की रात ग़ायब हो जाता है। घर का हर आदमी कहानी सुनाता है, पर पूरी बात कोई नहीं बताता।"
      },
      "mr": {
        "title": "द मूनस्टोन",
        "author": "विल्की कॉलिन्स",
        "blurb": "भारतातल्या एका देवळातून फार पूर्वी चोरलेला पिवळा हिरा, रेचलच्या वाढदिवसाच्या रात्री गायब होतो. घरातला प्रत्येक जण गोष्ट सांगतो, पण पूर्ण गोष्ट कुणीच सांगत नाही."
      },
      "ta": {
        "title": "த மூன்ஸ்டோன்",
        "author": "வில்கி காலின்ஸ்",
        "blurb": "இந்தியக் கோயில் ஒன்றிலிருந்து முன்பு திருடப்பட்ட மஞ்சள் வைரம், ரேச்சலின் பிறந்தநாள் இரவில் காணாமல் போகிறது. வீட்டில் எல்லோரும் கதை சொல்கிறார்கள், யாரும் முழுவதையும் சொல்வதில்லை."
      }
    }
  },
  {
    "slug": "phantom-of-the-opera",
    "gutenberg": 175,
    "year": 1910,
    "genres": [
      "mystery"
    ],
    "cover": {
      "kind": "cover",
      "year": 1911,
      "width": 640,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/175"
    },
    "opening": "The Opera ghost really existed.",
    "art": {
      "title": "The Ballet Class",
      "artist": "Edgar Degas",
      "url": "https://commons.wikimedia.org/wiki/File:Edgar_Degas_-_The_Ballet_Class_-_Google_Art_Project.jpg"
    },
    "text": {
      "en": {
        "title": "The Phantom of the Opera",
        "author": "Gaston Leroux",
        "blurb": "A masked man lives beneath the Paris Opera. He teaches Christine to sing like an angel, and he does not mean to share her with anyone."
      },
      "hi": {
        "title": "द फ़ैंटम ऑफ़ द ओपेरा",
        "author": "गैस्टन लरू",
        "blurb": "पेरिस ओपेरा के तहख़ानों में एक नक़ाबपोश रहता है। वह क्रिस्टीन को फ़रिश्तों जैसा गाना सिखाता है, और उसे किसी और का होने नहीं देना चाहता।"
      },
      "mr": {
        "title": "द फँटम ऑफ द ऑपेरा",
        "author": "गॅस्टन लरू",
        "blurb": "पॅरिस ऑपेराच्या तळघरात एक मुखवटाधारी माणूस राहतो. तो क्रिस्टीनला देवदूतासारखं गायला शिकवतो, आणि तिला दुसऱ्या कुणाची होऊ द्यायला तयार नाही."
      },
      "ta": {
        "title": "த ஃபேன்டம் ஆஃப் தி ஓபரா",
        "author": "காஸ்டன் லெரூ",
        "blurb": "பாரிஸ் ஓபராவின் நிலவறையில் ஒரு முகமூடி மனிதன் வாழ்கிறான். கிறிஸ்டீனுக்குத் தேவதைபோலப் பாடக் கற்றுத்தருகிறான். அவளை வேறு யாருக்கும் விட்டுத்தர அவன் தயாராக இல்லை."
      }
    }
  },
  {
    "slug": "call-of-the-wild",
    "gutenberg": 215,
    "year": 1903,
    "genres": [
      "adventure"
    ],
    "cover": {
      "kind": "cover",
      "year": 1903,
      "width": 463,
      "height": 700,
      "url": "https://www.gutenberg.org/ebooks/215"
    },
    "opening": "Buck did not read the newspapers, or he would have known that trouble was brewing, not alone for himself, but for every tide-water dog, strong of muscle",
    "art": {
      "title": "Lone Wolf",
      "artist": "Alfred Wierusz-Kowalski",
      "url": "https://commons.wikimedia.org/wiki/File:Alfred_Wierusz-Kowalski_-_Samotny_wilk.jpg"
    },
    "text": {
      "en": {
        "title": "The Call of the Wild",
        "author": "Jack London",
        "blurb": "Buck, a pampered house dog, is stolen and sold to pull sleds in the frozen north. The harder life gets, the more clearly he hears something calling from the forest."
      },
      "hi": {
        "title": "द कॉल ऑफ़ द वाइल्ड",
        "author": "जैक लंदन",
        "blurb": "लाड़-प्यार में पले कुत्ते बक को चुराकर बर्फ़ीले उत्तर में स्लेज खींचने के लिए बेच दिया जाता है। ज़िंदगी जितनी मुश्किल होती है, जंगल की पुकार उतनी ही साफ़ सुनाई देती है।"
      },
      "mr": {
        "title": "द कॉल ऑफ द वाइल्ड",
        "author": "जॅक लंडन",
        "blurb": "लाडात वाढलेल्या बक नावाच्या कुत्र्याला चोरून, बर्फाळ उत्तरेत स्लेज ओढण्यासाठी विकलं जातं. आयुष्य जितकं कठीण होतं, तितकी जंगलाची हाक त्याला स्पष्ट ऐकू येते."
      },
      "ta": {
        "title": "த கால் ஆஃப் த வைல்ட்",
        "author": "ஜாக் லண்டன்",
        "blurb": "செல்லமாக வளர்ந்த பக் என்ற நாயைத் திருடி, பனி உறைந்த வடக்கில் வண்டி இழுக்க விற்றுவிடுகிறார்கள். வாழ்க்கை கடினமாக ஆக, காட்டின் அழைப்பு அதற்குத் தெளிவாகக் கேட்கிறது."
      }
    }
  },
  {
    "slug": "doctor-moreau",
    "gutenberg": 159,
    "year": 1896,
    "genres": [
      "scifi"
    ],
    "cover": {
      "kind": "cover",
      "year": 1896,
      "width": 648,
      "height": 960,
      "url": "https://www.gutenberg.org/ebooks/159"
    },
    "opening": "On February the First 1887, the Lady Vain was lost by collision with a derelict when about the latitude 1° S.",
    "art": {
      "title": "The Dream",
      "artist": "Henri Rousseau",
      "url": "https://commons.wikimedia.org/wiki/File:Henri_Rousseau_005.jpg"
    },
    "text": {
      "en": {
        "title": "The Island of Doctor Moreau",
        "author": "H. G. Wells",
        "blurb": "A shipwrecked man is taken to an island where the servants have odd ears and recite strange laws at night. Then he learns what the doctor does in the locked room."
      },
      "hi": {
        "title": "द आइलैंड ऑफ़ डॉक्टर मोरो",
        "author": "एच. जी. वेल्स",
        "blurb": "जहाज़ डूबने से बचा एक आदमी ऐसे टापू पर पहुँचता है, जहाँ के लोगों के कान अजीब हैं और वे रात को अनोखे नियम दोहराते हैं। फिर उसे पता चलता है कि बंद कमरे में डॉक्टर क्या करता है।"
      },
      "mr": {
        "title": "द आयलंड ऑफ डॉक्टर मोरो",
        "author": "एच. जी. वेल्स",
        "blurb": "जहाज बुडून वाचलेला एक माणूस अशा बेटावर पोहोचतो, जिथल्या लोकांचे कान विचित्र आहेत आणि ते रात्री अजब नियम म्हणतात. मग बंद खोलीत डॉक्टर काय करतो, हे त्याला कळतं."
      },
      "ta": {
        "title": "தி ஐலண்ட் ஆஃப் டாக்டர் மோரோ",
        "author": "எச். ஜி. வெல்ஸ்",
        "blurb": "கப்பல் விபத்தில் தப்பிய ஒருவர் ஒரு தீவை அடைகிறார். அங்கிருப்போரின் காதுகள் விசித்திரமானவை, இரவில் அவர்கள் வினோத விதிகளை ஓதுகிறார்கள். பூட்டிய அறையில் டாக்டர் என்ன செய்கிறார் என்பது பிறகு தெரிகிறது."
      }
    }
  }
];
