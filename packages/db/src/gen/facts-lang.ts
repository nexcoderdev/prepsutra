/** Curated English and Hindi language fact tables (see facts.ts for the row formats). */
import type { FactTable } from "./facts";

export const ENGLISH_TABLES: Record<string, FactTable[]> = {
  synonyms: [
    {
      kind: "pair",
      lang: "en",
      qEn: (w) => `Select the most appropriate SYNONYM of the given word.\n${w}`,
      qHi: (w) => `दिए गए शब्द का सबसे उपयुक्त समानार्थी (SYNONYM) चुनिए।\n${w}`,
      rows: `
        Abundant|Plentiful
        Brave|Courageous
        Candid|Frank
        Diligent|Hardworking
        Eminent|Distinguished
        Frugal|Thrifty
        Gigantic|Huge
        Hostile|Unfriendly
        Imitate|Copy
        Jubilant|Joyful
        Lethargic|Sluggish
        Meticulous|Thorough
        Novice|Beginner
        Obstinate|Stubborn
        Prudent|Wise
        Quarrel|Dispute
        Reluctant|Unwilling
        Scarce|Rare
        Tranquil|Calm
        Vanish|Disappear
        Wealthy|Rich
        Zeal|Enthusiasm
        Benevolent|Kind
        Conceal|Hide
        Endeavour|Attempt
        Genuine|Authentic
        Hazard|Danger
        Inquire|Ask
        Lucid|Clear
        Mend|Repair
        Obsolete|Outdated
        Precise|Exact
        Swift|Quick
        Timid|Shy
        Vacant|Empty
        Wrath|Anger
        Adversary|Opponent
        Feeble|Weak
        Commence|Begin
        Abandon|Desert`,
    },
  ],
  antonyms: [
    {
      kind: "pair",
      lang: "en",
      qEn: (w) => `Select the most appropriate ANTONYM of the given word.\n${w}`,
      qHi: (w) => `दिए गए शब्द का सबसे उपयुक्त विलोम (ANTONYM) चुनिए।\n${w}`,
      rows: `
        Ancient|Modern
        Victory|Defeat
        Generous|Stingy
        Artificial|Natural
        Humble|Arrogant
        Accept|Reject
        Optimist|Pessimist
        Barren|Fertile
        Brave|Cowardly
        Superior|Inferior
        Transparent|Opaque
        Permanent|Temporary
        Include|Exclude
        Maximum|Minimum
        Rigid|Flexible
        Shallow|Deep
        Praise|Criticise
        Import|Export
        Guilty|Innocent
        Ascend|Descend
        Lend|Borrow
        Profit|Loss
        Scarcity|Abundance
        Majority|Minority
        Hope|Despair
        Attack|Defend
        Rough|Smooth
        Friend|Foe
        Wisdom|Folly
        Former|Latter`,
    },
  ],
  idioms: [
    {
      kind: "pair",
      lang: "en",
      qEn: (w) => `Select the most appropriate meaning of the given idiom.\n${w}`,
      qHi: (w) => `दिए गए मुहावरे (idiom) का सबसे उपयुक्त अर्थ चुनिए।\n${w}`,
      rows: `
        A piece of cake|Very easy
        Break the ice|To start a conversation
        Once in a blue moon|Very rarely
        Hit the nail on the head|To be exactly right
        Cry over spilt milk|To regret what cannot be undone
        Burn the midnight oil|To work late into the night
        Spill the beans|To reveal a secret
        A blessing in disguise|Something good that seemed bad at first
        Beat about the bush|To avoid the main point
        Call it a day|To stop working
        Add fuel to the fire|To make a bad situation worse
        At the eleventh hour|At the last moment
        Bury the hatchet|To make peace
        In hot water|In trouble
        A white elephant|A costly but useless possession
        Turn a deaf ear|To ignore a request
        By leaps and bounds|Very rapidly
        Apple of one's eye|A much loved person
        Hand in glove|In close association
        Red-letter day|A memorable day
        Bolt from the blue|A complete surprise
        Crocodile tears|False sorrow
        Under the weather|Feeling unwell
        See eye to eye|To agree fully
        Pull someone's leg|To tease someone
        Make ends meet|To manage with little money`,
    },
  ],
  "one-word": [
    {
      kind: "pair",
      lang: "en",
      qEn: (w) => `Select the option that can be used as a one-word substitute for the given group of words.\n${w}`,
      qHi: (w) => `दिए गए शब्द-समूह के लिए एक शब्द (one-word substitute) चुनिए।\n${w}`,
      rows: `
        One who does not believe in God|Atheist
        A person who knows many languages|Polyglot
        The life history of a person written by himself|Autobiography
        One who travels on foot|Pedestrian
        A place where birds are kept|Aviary
        A place where bees are kept|Apiary
        The scientific study of birds|Ornithology
        A person who eats too much|Glutton
        The killing of a king|Regicide
        A cure for all diseases|Panacea
        One who cannot be corrected|Incorrigible
        Handwriting that cannot be read|Illegible
        An abnormal fear of water|Hydrophobia
        Government by the people|Democracy
        Government by a few|Oligarchy
        One who hates mankind|Misanthrope
        A speech made without preparation|Extempore
        A person who loves his country|Patriot
        A place where dead bodies are kept|Mortuary
        One who is present everywhere|Omnipresent
        One who knows everything|Omniscient
        One who is all-powerful|Omnipotent
        A child whose parents are dead|Orphan
        Words inscribed on a tomb|Epitaph
        One who lives alone away from society|Hermit
        Fit to be eaten|Edible
        A doctor who treats children|Paediatrician
        A doctor who treats skin diseases|Dermatologist
        The study of ancient remains|Archaeology`,
    },
  ],
  spelling: [
    {
      kind: "pick",
      qEn: "Select the correctly spelt word.",
      qHi: "सही वर्तनी (spelling) वाला शब्द चुनिए।",
      rows: `
        Accommodate|Acommodate;Accomodate;Acomodate
        Necessary|Neccessary;Necesary;Neccesary
        Embarrass|Embarass;Embarras;Emberrass
        Occurrence|Occurence;Ocurrence;Occurrance
        Separate|Seperate;Separete;Seperete
        Definitely|Definately;Definitly;Defenitely
        Privilege|Priviledge;Privelege;Privilage
        Maintenance|Maintainance;Maintenence;Mantenance
        Conscience|Concience;Consience;Conscence
        Rhythm|Rythm;Rhythem;Rythem
        Millennium|Millenium;Milennium;Milenium
        Questionnaire|Questionaire;Questionnare;Questionare
        Committee|Comittee;Commitee;Comitee
        Guarantee|Garantee;Guarentee;Guarantie
        Bureaucracy|Beaurocracy;Bureaucrasy;Burocracy
        Entrepreneur|Entrepeneur;Entreprenuer;Enterpreneur
        Liaison|Liason;Liasion;Laison
        Mischievous|Mischievious;Mischevous;Mischivous
        Pronunciation|Pronounciation;Pronunsiation;Pronunciasion
        Recommend|Recomend;Reccommend;Reccomend
        Achievement|Acheivement;Achievment;Acheivment
        Grammar|Grammer;Gramar;Gramer
        Irresistible|Irresistable;Iresistible;Irrisistible
        Hierarchy|Heirarchy;Hierarchi;Hierarcy
        Lieutenant|Leutenant;Lieutanant;Lieutenent
        Parliament|Parliment;Parlament;Parliamant
        Restaurant|Restaurent;Resturant;Restaraunt
        Vacuum|Vaccum;Vacume;Vaccuum`,
    },
  ],
  "fill-blanks": [
    {
      kind: "blank",
      qEn: "Select the most appropriate option to fill in the blank.",
      qHi: "रिक्त स्थान भरने के लिए सबसे उपयुक्त विकल्प चुनिए।",
      rows: `
        He has been living here ___ 2015.|since|for;from;by
        She is good ___ mathematics.|at|in;on;with
        The meeting will start ___ 10 a.m.|at|on;in;for
        He is fond ___ music.|of|for;with;in
        She was born ___ a Monday.|on|in;at;by
        I prefer tea ___ coffee.|to|than;from;with
        The book is divided ___ five chapters.|into|on;to;among
        He is senior ___ me.|to|than;from;over
        She is ___ honest woman.|an|a;much;few
        He insisted ___ going there.|on|for;at;to
        Neither he nor I ___ responsible.|am|is;are;be
        Each of the students ___ given a prize.|was|were;are;have
        The sun ___ in the east.|rises|rose;rising;risen
        If I ___ a bird, I would fly.|were|am;is;will be
        She has ___ her homework.|done|did;do;doing
        He congratulated me ___ my success.|on|for;at;with
        We should abide ___ the rules.|by|with;to;in
        The thief was accused ___ theft.|of|for;with;about
        He is married ___ a doctor.|to|with;by;for
        She apologised ___ being late.|for|of;to;on
        Ram is the tallest ___ all the boys.|of|than;from;to
        I have lived here ___ ten years.|for|since;from;by
        He ___ to school every day.|goes|go;going;gone
        The children ___ playing in the park now.|are|is;was;has
        Hardly had he reached the station ___ the train left.|when|than;then;and
        No sooner did he arrive ___ it started raining.|than|then;when;as
        I am looking forward ___ meeting you.|to|for;at;in
        He is ___ European citizen.|a|an;much;any`,
    },
  ],
  voice: [
    {
      kind: "qa",
      conceptEn: "Passive voice: object becomes subject; verb = form of 'be' (in the same tense) + past participle.",
      conceptHi: "कर्मवाच्य: कर्म कर्ता बनता है; क्रिया = उसी काल में 'be' का रूप + past participle।",
      rows: `
        Select the correct passive form: She writes a letter.|सही कर्मवाच्य (passive) रूप चुनिए: She writes a letter.|A letter is written by her.|A letter is written by her.|A letter was written by her.;A letter has been written by her.;A letter is being written by her.
        Select the correct passive form: They are building a house.|सही कर्मवाच्य (passive) रूप चुनिए: They are building a house.|A house is being built by them.|A house is being built by them.|A house is built by them.;A house was being built by them.;A house has been built by them.
        Select the correct passive form: He has finished the work.|सही कर्मवाच्य (passive) रूप चुनिए: He has finished the work.|The work has been finished by him.|The work has been finished by him.|The work had been finished by him.;The work was finished by him.;The work is finished by him.
        Select the correct passive form: The teacher punished the boy.|सही कर्मवाच्य (passive) रूप चुनिए: The teacher punished the boy.|The boy was punished by the teacher.|The boy was punished by the teacher.|The boy is punished by the teacher.;The boy has been punished by the teacher.;The boy had been punished by the teacher.
        Select the correct passive form: Ram will help Shyam.|सही कर्मवाच्य (passive) रूप चुनिए: Ram will help Shyam.|Shyam will be helped by Ram.|Shyam will be helped by Ram.|Shyam would be helped by Ram.;Shyam will have been helped by Ram.;Shyam is helped by Ram.
        Select the correct passive form: Open the door.|सही कर्मवाच्य (passive) रूप चुनिए: Open the door.|Let the door be opened.|Let the door be opened.|The door is opened.;The door was opened.;The door should open.
        Select the correct passive form: The cat killed the rat.|सही कर्मवाच्य (passive) रूप चुनिए: The cat killed the rat.|The rat was killed by the cat.|The rat was killed by the cat.|The rat is killed by the cat.;The rat had killed the cat.;The rat has been killed by the cat.
        Select the correct passive form: People speak English all over the world.|सही कर्मवाच्य (passive) रूप चुनिए: People speak English all over the world.|English is spoken all over the world.|English is spoken all over the world.|English was spoken all over the world.;English is being spoken all over the world.;English has spoken all over the world.
        Select the correct passive form: She was singing a song.|सही कर्मवाच्य (passive) रूप चुनिए: She was singing a song.|A song was being sung by her.|A song was being sung by her.|A song was sung by her.;A song is being sung by her.;A song had been sung by her.
        Select the correct passive form: The police caught the thief.|सही कर्मवाच्य (passive) रूप चुनिए: The police caught the thief.|The thief was caught by the police.|The thief was caught by the police.|The thief is caught by the police.;The thief has caught the police.;The thief was being caught by the police.`,
    },
  ],
  narration: [
    {
      kind: "qa",
      conceptEn: "Indirect speech: past reporting verb shifts the tense back; pronouns and time words change; universal truths keep the present tense.",
      conceptHi: "अप्रत्यक्ष कथन: reporting verb भूतकाल में हो तो काल पीछे जाता है; सर्वनाम व समय-सूचक शब्द बदलते हैं; सार्वभौमिक सत्य वर्तमान में ही रहता है।",
      rows: `
        Select the correct indirect speech: He said, "I am busy."|सही अप्रत्यक्ष कथन चुनिए: He said, "I am busy."|He said that he was busy.|He said that he was busy.|He said that I was busy.;He said that he has been busy.;He told that he was busy.
        Select the correct indirect speech: She said to me, "Where do you live?"|सही अप्रत्यक्ष कथन चुनिए: She said to me, "Where do you live?"|She asked me where I lived.|She asked me where I lived.|She asked me where did I live.;She said me where I lived.;She asked me where do you live.
        Select the correct indirect speech: The teacher said, "The earth moves round the sun."|सही अप्रत्यक्ष कथन चुनिए: The teacher said, "The earth moves round the sun."|The teacher said that the earth moves round the sun.|The teacher said that the earth moves round the sun.|The teacher said that the earth moved round the sun.;The teacher said that the earth had moved round the sun.;The teacher told that the earth moves round the sun.
        Select the correct indirect speech: He said to me, "Please help me."|सही अप्रत्यक्ष कथन चुनिए: He said to me, "Please help me."|He requested me to help him.|He requested me to help him.|He requested me to help me.;He said me to please help him.;He requested that I help me.
        Select the correct indirect speech: Ram said, "I will go tomorrow."|सही अप्रत्यक्ष कथन चुनिए: Ram said, "I will go tomorrow."|Ram said that he would go the next day.|Ram said that he would go the next day.|Ram said that he will go tomorrow.;Ram said that I would go the next day.;Ram said that he would go tomorrow.
        Select the correct indirect speech: She said, "I have finished my work."|सही अप्रत्यक्ष कथन चुनिए: She said, "I have finished my work."|She said that she had finished her work.|She said that she had finished her work.|She said that she has finished her work.;She said that I had finished my work.;She said that she finished my work.
        Select the correct indirect speech: He said to them, "Do not make a noise."|सही अप्रत्यक्ष कथन चुनिए: He said to them, "Do not make a noise."|He told them not to make a noise.|He told them not to make a noise.|He told them do not make a noise.;He said them not to make a noise.;He told them to not making a noise.
        Select the correct indirect speech: He asked me, "Are you coming?"|सही अप्रत्यक्ष कथन चुनिए: He asked me, "Are you coming?"|He asked me if I was coming.|He asked me if I was coming.|He asked me if I am coming.;He asked me was I coming.;He asked me if you were coming.`,
    },
  ],
};

export const ENGLISH_ERROR_ROWS = `
  One of my friend / is going / to Delhi / tomorrow.|0|'friend' should be 'friends' after 'one of'
  He did not / knew the answer / to the question / asked by the teacher.|1|after 'did not' use the base form 'know'
  The furniture / of this house / are very / expensive.|2|'furniture' is uncountable, so use 'is'
  Each of the boys / have / completed / the assignment.|1|'each of' takes a singular verb: 'has'
  She is / more cleverer / than / her sister.|1|double comparative; use 'cleverer'
  He is / one of the best player / of / our team.|1|'one of the best' takes a plural noun: 'players'
  The news / are / not / true.|1|'news' is singular: 'is'
  Neither of the two brothers / were / present / at the function.|1|'neither of' takes a singular verb: 'was'
  She returned back / home / after / the meeting.|0|'returned back' is redundant; use 'returned'
  My father / gave me / a good advice / yesterday.|2|'advice' is uncountable; drop 'a'
  He has been working / in this office / since / five years.|2|for a period of time use 'for'
  I am / looking forward / to meet / you.|2|'looking forward to' takes a gerund: 'to meeting'
  The cattle / is grazing / in / the field.|1|'cattle' is plural: 'are grazing'
  He told / that he / would come / the next day.|0|'told' needs an object; use 'said'
  The number of students / in the class / are / forty.|2|'the number of' takes a singular verb: 'is'
  If I was / a bird, / I would fly / in the sky.|0|for an imaginary condition use 'If I were'
  She has / a lot of / luggages / with her.|2|'luggage' is uncountable: 'luggage'
  He is / senior than / me / in the office.|1|'senior' takes 'to': 'senior to'
  I have seen / him / yesterday / at the market.|0|with 'yesterday' use the simple past: 'I saw'
  Both of them / are / good singers, / isn't it?|3|the tag must match 'are': 'aren't they?'
  The police / has arrested / the thief / last night.|1|'police' is plural and 'last night' needs the past: 'arrested'
  Ram and Shyam / loves / each other / very much.|1|a compound subject takes a plural verb: 'love'
  He prefers / tea / than / coffee.|2|'prefer' takes 'to': 'prefer tea to coffee'
  Unless you / do not work hard, / you will not / pass the exam.|1|'unless' already means 'if not': 'work hard'
  She is / the most / tallest girl / in the class.|2|double superlative; use 'the tallest'
  I did not / went / to school / today.|1|after 'did not' use the base form 'go'
  We discussed / about / the problem / for hours.|1|'discuss' takes no preposition; drop 'about'
  He was / so tired / that he cannot / walk any further.|2|sequence of tenses: 'could not'
  Mathematics / are / my favourite / subject.|1|'mathematics' is singular: 'is'
  The sceneries / of Kashmir / are / beautiful.|0|'scenery' is uncountable: 'The scenery … is'
  Hardly had I / reached the station / than / the train left.|2|'hardly' is followed by 'when'
  No sooner did / he arrive / when / it started raining.|2|'no sooner' is followed by 'than'
  The boy / who's bag / was stolen / is crying.|1|possessive relative pronoun is 'whose'
  He is / an honest / and an hardworking / man.|2|'hardworking' begins with a consonant sound: 'a hardworking'
  Let he / go / to the market / now.|0|'let' takes an object pronoun: 'Let him'
  She has / been living / here / since ten years.|3|for a period of time use 'for ten years'
  The teacher / as well as / the students / were present.|3|with 'as well as' the verb agrees with the first subject: 'was present'
  One should / keep his / promises / always.|1|'one' is followed by 'one's': 'keep one's'
  I am / used to / work / late at night.|2|'used to' (accustomed) takes a gerund: 'working'
`;

export const HINDI_TABLES: Record<string, FactTable[]> = {
  paryayvachi: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Choose the synonym (paryayvachi) of the Hindi word: ${w}`,
      qHi: (w) => `'${w}' का पर्यायवाची शब्द चुनिए।`,
      rows: `
        कमल|पंकज
        सूर्य|दिनकर
        चंद्रमा|सुधाकर
        आकाश|गगन
        पृथ्वी|धरा
        जल|नीर
        अग्नि|अनल
        वायु|पवन
        पर्वत|गिरि
        नदी|सरिता
        समुद्र|सागर
        वृक्ष|तरु
        घर|गृह
        आँख|नयन
        हाथ|हस्त
        रात|रजनी
        बादल|मेघ
        सोना|कनक
        पुत्र|सुत
        राजा|नृप
        हाथी|गज
        घोड़ा|अश्व
        सिंह|केसरी
        बंदर|कपि
        फूल|पुष्प
        मित्र|सखा
        शत्रु|रिपु
        देवता|सुर
        बिजली|दामिनी
        अमृत|सुधा
        इच्छा|अभिलाषा
        क्रोध|रोष`,
    },
  ],
  vilom: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Choose the antonym (vilom) of the Hindi word: ${w}`,
      qHi: (w) => `'${w}' का विलोम शब्द चुनिए।`,
      rows: `
        आदि|अंत
        आय|व्यय
        आशा|निराशा
        उदय|अस्त
        उत्थान|पतन
        उन्नति|अवनति
        कठोर|कोमल
        कृतज्ञ|कृतघ्न
        गुण|दोष
        जय|पराजय
        जीवन|मृत्यु
        निर्माण|विनाश
        प्राचीन|अर्वाचीन
        मान|अपमान
        यश|अपयश
        लाभ|हानि
        सुख|दुःख
        स्वतंत्र|परतंत्र
        सगुण|निर्गुण
        सजीव|निर्जीव
        आस्तिक|नास्तिक
        अमृत|विष
        उपकार|अपकार
        आकर्षण|विकर्षण
        अनुराग|विराग
        एक|अनेक
        दाता|याचक
        मौखिक|लिखित
        स्थूल|सूक्ष्म`,
    },
  ],
  muhavare: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Choose the correct meaning of the Hindi idiom (muhavara): ${w}`,
      qHi: (w) => `मुहावरे '${w}' का सही अर्थ चुनिए।`,
      rows: `
        आँख का तारा|बहुत प्यारा
        अक्ल पर पत्थर पड़ना|बुद्धि भ्रष्ट होना
        आसमान सिर पर उठाना|बहुत शोर करना
        ईद का चाँद होना|बहुत दिनों बाद दिखाई देना
        उल्टी गंगा बहाना|नियम के विरुद्ध काम करना
        कान भरना|चुगली करना
        गागर में सागर भरना|थोड़े में बहुत कहना
        घी के दीये जलाना|खुशियाँ मनाना
        दाँतों तले उँगली दबाना|आश्चर्यचकित होना
        नौ दो ग्यारह होना|भाग जाना
        पानी-पानी होना|बहुत लज्जित होना
        हाथ पीले करना|विवाह करना
        अंगूठा दिखाना|साफ़ इनकार करना
        आग बबूला होना|बहुत क्रोधित होना
        कलेजा मुँह को आना|बहुत घबरा जाना
        खून-पसीना एक करना|कठिन परिश्रम करना
        छाती पर मूँग दलना|पास रहकर दुख देना
        टस से मस न होना|अपनी बात पर अड़े रहना
        दाल न गलना|सफल न होना
        मुँह में पानी आना|ललचाना
        आँखें बिछाना|प्रेम से स्वागत करना
        श्रीगणेश करना|कार्य आरंभ करना`,
    },
  ],
  lokokti: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Choose the correct meaning of the Hindi proverb (lokokti): ${w}`,
      qHi: (w) => `लोकोक्ति '${w}' का सही अर्थ चुनिए।`,
      rows: `
        अधजल गगरी छलकत जाय|ओछा व्यक्ति अधिक दिखावा करता है
        अब पछताए होत क्या जब चिड़िया चुग गई खेत|समय निकल जाने पर पछताना व्यर्थ है
        ऊँट के मुँह में जीरा|आवश्यकता से बहुत कम
        नाच न जाने आँगन टेढ़ा|अपनी अयोग्यता का दोष दूसरों पर डालना
        जिसकी लाठी उसकी भैंस|शक्तिशाली की ही जीत होती है
        दूर के ढोल सुहावने|दूर की वस्तु अच्छी लगती है
        बंदर क्या जाने अदरक का स्वाद|मूर्ख गुण की कद्र नहीं जानता
        घर का भेदी लंका ढाए|आपसी फूट से विनाश होता है
        एक पंथ दो काज|एक काम से दो लाभ
        चोर की दाढ़ी में तिनका|दोषी व्यक्ति स्वयं शंकित रहता है
        जैसी करनी वैसी भरनी|कर्म के अनुसार फल मिलता है
        होनहार बिरवान के होत चीकने पात|महान व्यक्ति के गुण बचपन में ही दिखने लगते हैं`,
    },
  ],
  "tatsam-tadbhav": [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Choose the tadbhav form of the tatsam word: ${w}`,
      qHi: (w) => `तत्सम शब्द '${w}' का तद्भव रूप चुनिए।`,
      rEn: (w) => `Choose the tatsam form of the tadbhav word: ${w}`,
      rHi: (w) => `तद्भव शब्द '${w}' का तत्सम रूप चुनिए।`,
      rows: `
        अग्नि|आग
        अक्षि|आँख
        कर्ण|कान
        हस्त|हाथ
        दुग्ध|दूध
        सर्प|साँप
        ग्राम|गाँव
        मयूर|मोर
        सूर्य|सूरज
        चंद्र|चाँद
        कर्म|काम
        दंत|दाँत
        मुख|मुँह
        पुष्प|फूल
        उष्ट्र|ऊँट
        घृत|घी
        दधि|दही
        अश्रु|आँसू
        क्षेत्र|खेत
        रात्रि|रात
        कूप|कुआँ
        शुष्क|सूखा
        मृत्यु|मौत
        ओष्ठ|होंठ
        कपोत|कबूतर
        गृह|घर
        चर्म|चमड़ा
        दीपक|दीया
        सप्त|सात
        अष्ट|आठ
        पक्षी|पंछी
        शृगाल|सियार
        काष्ठ|काठ
        हरिद्रा|हल्दी
        आम्र|आम`,
    },
  ],
  "vakyansh-ek-shabd": [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Choose one word for the Hindi phrase: ${w}`,
      qHi: (w) => `'${w}' — इस वाक्यांश के लिए एक शब्द चुनिए।`,
      rows: `
        जिसका कोई शत्रु न हो|अजातशत्रु
        जो ईश्वर में विश्वास रखता हो|आस्तिक
        जो ईश्वर में विश्वास न रखता हो|नास्तिक
        जो कम बोलता हो|मितभाषी
        जो किए गए उपकार को माने|कृतज्ञ
        जो किए गए उपकार को न माने|कृतघ्न
        जिसकी कोई उपमा न हो|अनुपम
        जो कभी न मरे|अमर
        जिसे जीता न जा सके|अजेय
        जो सब कुछ जानता हो|सर्वज्ञ
        जो दिखाई न दे|अदृश्य
        जो पढ़ना-लिखना न जानता हो|निरक्षर
        जिसका आदि न हो|अनादि
        जिसका अंत न हो|अनंत
        जो मांस खाता हो|मांसाहारी
        जो अपना देश छोड़कर दूसरे देश में रहता हो|प्रवासी
        जो आसानी से प्राप्त हो|सुलभ
        जो कठिनाई से प्राप्त हो|दुर्लभ
        जो सहन न हो सके|असह्य
        जो गिना न जा सके|अगणित
        जिसका कोई आधार न हो|निराधार
        जो पहले कभी न हुआ हो|अभूतपूर्व
        आकाश में विचरण करने वाला|नभचर
        जल में रहने वाला|जलचर`,
    },
  ],
  sandhi: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Which type of sandhi is in the Hindi word: ${w}`,
      qHi: (w) => `'${w}' में कौन-सी संधि है?`,
      conceptEn: "Swar sandhi: dirgh, gun, vriddhi, yan, ayadi; plus vyanjan and visarg sandhi.",
      conceptHi: "स्वर संधि: दीर्घ, गुण, वृद्धि, यण, अयादि; इसके अलावा व्यंजन और विसर्ग संधि।",
      rows: `
        विद्यालय|दीर्घ संधि
        हिमालय|दीर्घ संधि
        परमात्मा|दीर्घ संधि
        पुस्तकालय|दीर्घ संधि
        सूर्योदय|गुण संधि
        महेश|गुण संधि
        रमेश|गुण संधि
        देवेन्द्र|गुण संधि
        गणेश|गुण संधि
        सदैव|वृद्धि संधि
        महौषध|वृद्धि संधि
        एकैक|वृद्धि संधि
        इत्यादि|यण संधि
        स्वागत|यण संधि
        प्रत्येक|यण संधि
        अत्यधिक|यण संधि
        नयन|अयादि संधि
        पवन|अयादि संधि
        गायक|अयादि संधि
        पावक|अयादि संधि
        जगदीश|व्यंजन संधि
        सज्जन|व्यंजन संधि
        उल्लास|व्यंजन संधि
        उज्ज्वल|व्यंजन संधि
        निश्चल|विसर्ग संधि
        दुर्जन|विसर्ग संधि
        मनोहर|विसर्ग संधि
        नमस्ते|विसर्ग संधि`,
    },
  ],
  samas: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Which type of samas (compound) is the Hindi word: ${w}`,
      qHi: (w) => `'${w}' में कौन-सा समास है?`,
      rows: `
        राजपुत्र|तत्पुरुष समास
        देशभक्ति|तत्पुरुष समास
        रसोईघर|तत्पुरुष समास
        यथाशक्ति|अव्ययीभाव समास
        प्रतिदिन|अव्ययीभाव समास
        आजन्म|अव्ययीभाव समास
        नीलकमल|कर्मधारय समास
        महात्मा|कर्मधारय समास
        चंद्रमुख|कर्मधारय समास
        त्रिलोक|द्विगु समास
        चौराहा|द्विगु समास
        पंचवटी|द्विगु समास
        सप्ताह|द्विगु समास
        माता-पिता|द्वंद्व समास
        राम-लक्ष्मण|द्वंद्व समास
        दाल-रोटी|द्वंद्व समास
        पाप-पुण्य|द्वंद्व समास
        लंबोदर|बहुव्रीहि समास
        चक्रपाणि|बहुव्रीहि समास
        गजानन|बहुव्रीहि समास`,
    },
  ],
  ras: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `What is the sthayi bhav (permanent emotion) of ${w} ras?`,
      qHi: (w) => `'${w}' रस का स्थायी भाव क्या है?`,
      rEn: (w) => `Sthayi bhav '${w}' belongs to which ras?`,
      rHi: (w) => `स्थायी भाव '${w}' किस रस का है?`,
      rows: `
        शृंगार|रति
        हास्य|हास
        करुण|शोक
        रौद्र|क्रोध
        वीर|उत्साह
        भयानक|भय
        वीभत्स|जुगुप्सा
        अद्भुत|विस्मय
        शांत|निर्वेद`,
    },
  ],
  sahitya: [
    {
      kind: "pair",
      lang: "hi",
      qEn: (w) => `Who is the author of the Hindi work '${w}'?`,
      qHi: (w) => `'${w}' के रचनाकार कौन हैं?`,
      rows: `
        गोदान|प्रेमचंद
        कामायनी|जयशंकर प्रसाद
        रामचरितमानस|तुलसीदास
        पद्मावत|मलिक मुहम्मद जायसी
        मधुशाला|हरिवंश राय बच्चन
        सूरसागर|सूरदास
        उर्वशी|रामधारी सिंह 'दिनकर'
        राग दरबारी|श्रीलाल शुक्ल
        मैला आँचल|फणीश्वरनाथ 'रेणु'
        यामा|महादेवी वर्मा
        साकेत|मैथिलीशरण गुप्त
        गुनाहों का देवता|धर्मवीर भारती
        चिदंबरा|सुमित्रानंदन पंत
        राम की शक्ति पूजा|सूर्यकांत त्रिपाठी 'निराला'
        तमस|भीष्म साहनी
        पृथ्वीराज रासो|चंदबरदाई
        बिहारी सतसई|बिहारी
        आधे-अधूरे|मोहन राकेश
        झूठा सच|यशपाल`,
    },
  ],
  vartani: [
    {
      kind: "pick",
      qEn: "Choose the correctly spelt Hindi word.",
      qHi: "शुद्ध वर्तनी वाला शब्द चुनिए।",
      rows: `
        उज्ज्वल|उज्वल;उज्जवल;उजवल
        आशीर्वाद|आर्शीवाद;आशिर्वाद;आशीरवाद
        कवयित्री|कवियत्री;कवियित्री;कवयत्री
        परीक्षा|परिक्षा;परीच्छा;पारीक्षा
        अत्यधिक|अत्याधिक;अतयधिक;अत्यधीक
        उपर्युक्त|उपरोक्त;उपरयुक्त;ऊपर्युक्त
        दृष्टि|द्रष्टि;दृष्टी;द्रिष्टि
        इतिहास|ईतिहास;इतीहास;इतिहाश
        प्रदर्शनी|प्रदर्शिनी;प्रर्दशनी;प्रदरशनी
        अनुगृहीत|अनुग्रहीत;अनुगृहित;अनूगृहीत
        संन्यासी|सन्यासी;संयासी;सन्नयासी
        ऐतिहासिक|एतिहासिक;ऐतीहासिक;ऐतिहासीक
        बहुमूल्य|बहूमूल्य;बहुमुल्य;बहुमूलय
        सम्मान|सन्मान;सममान;सम्माण`,
    },
  ],
};
