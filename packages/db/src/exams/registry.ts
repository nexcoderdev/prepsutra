/**
 * Exam registry: official pattern + syllabus for every major Indian competitive exam.
 *
 * Sources: the latest notifications of each board as summarised on their official sites (links per exam).
 * Patterns change between cycles — the UI always says "official notification se verify karein".
 * Topic weights inside a section are INDICATIVE (boards publish section counts, not topic counts); they only
 * steer how mocks are assembled. Where even the section split is unpublished, patternBasis = "indicative".
 */
import type { ExamCategory, ExamDef, ExamPaper, ExamSection, TopicWeight } from "./types";
import type { SubjectKey } from "./topics";

/** "percentage:2 profit-loss:3" -> TopicWeight[] for one subject */
function w(subject: SubjectKey, spec: string): TopicWeight[] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((pair) => {
      const [topic, n] = pair.split(":");
      return { subject, topic: topic!, weight: Number(n ?? 1) || 1 };
    });
}

function sec(
  id: string,
  name: string,
  nameHi: string,
  questions: number,
  marks: number,
  negative: number,
  topics: TopicWeight[],
  opts: Partial<Pick<ExamSection, "syllabusExtra" | "syllabusExtraHi" | "qualifying">> = {},
): ExamSection {
  return { id, name, nameHi, questions, marks, negative, topics, ...opts };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- topic profiles
const SSC_QUANT = w("quant", "number-system:2 simplification:1 percentage:2 profit-loss:2 si-ci:1 ratio-proportion:2 average:1 time-work:1 speed-distance:1 algebra:3 geometry:3 mensuration:2 trigonometry:3 data-interpretation:2");
const BASIC_QUANT = w("quant", "number-system:2 simplification:3 hcf-lcm:1 percentage:2 profit-loss:2 si-ci:1 ratio-proportion:2 average:2 time-work:2 speed-distance:2 ages:1 mensuration:2 algebra:1 geometry:1");
const SSC_REASONING = w("reasoning", "analogy:3 classification:3 number-series:2 letter-series:1 coding-decoding:3 blood-relation:1 direction:1 order-ranking:1 syllogism:2 venn-diagram:1 mirror-water:1 paper-folding:1 embedded-figure:1 counting-figures:1 figure-series:1 figure-classification:1 missing-number:2 dictionary-order:1");
const BASIC_REASONING = w("reasoning", "analogy:3 classification:3 number-series:3 letter-series:2 coding-decoding:3 blood-relation:2 direction:2 order-ranking:1 venn-diagram:1 mirror-water:1 counting-figures:1 figure-series:1 figure-classification:1 paper-folding:1 embedded-figure:1 missing-number:2 calendar-clock:1 dictionary-order:1");
const SSC_ENGLISH = w("english", "error-spotting:3 fill-blanks:3 synonyms:2 antonyms:2 idioms:2 one-word:2 spelling:2 cloze-test:5 sentence-improvement:2 voice:1 narration:1");
const BANK_ENGLISH = w("english", "reading-comprehension:8 cloze-test:5 error-spotting:5 fill-blanks:5 para-jumbles:4 sentence-improvement:2 synonyms:1");
const BANK_QUANT = w("quant", "simplification:5 approximation:2 number-series:5 data-interpretation:10 quadratic:5 percentage:1 profit-loss:1 si-ci:1 ratio-proportion:1 average:1 time-work:1 speed-distance:1 ages:1 mixture-alligation:1 partnership:1 probability:1");
const BANK_REASONING = w("reasoning", "puzzle:10 seating-arrangement:6 syllogism:4 inequality:4 coding-decoding:3 blood-relation:2 direction:2 order-ranking:2 letter-series:1 data-sufficiency:1");
const GA_MIX = [
  ...w("ga", "current-affairs:4 static-gk:2 sports:1 awards:1 books-authors:1 important-days:1 art-culture:1 schemes:1"),
  ...w("history", "ancient:1 medieval:1 modern:2"),
  ...w("polity", "constitution:1 fundamental-rights:1 parliament:1"),
  ...w("geography", "indian:2 physical:1 environment:1"),
  ...w("economy", "basics:1 banking:1"),
  ...w("science", "physics:2 chemistry:2 biology:2"),
];
const RRB_GA = [
  ...w("ga", "current-affairs:6 static-gk:3 sports:1 awards:1 art-culture:1 schemes:1 organisations:1"),
  ...w("history", "ancient:1 medieval:1 modern:1 freedom-struggle:2"),
  ...w("polity", "constitution:2 parliament:1"),
  ...w("geography", "indian:2 physical:1 environment:1"),
  ...w("economy", "basics:1 budget:1"),
  ...w("computer", "fundamentals:1"),
];
const SCIENCE_10 = w("science", "physics:3 chemistry:3 biology:3");
const HINDI_GENERAL = w("hindi", "sandhi:2 samas:2 upsarg-pratyay:1 paryayvachi:2 vilom:2 tatsam-tadbhav:1 muhavare:2 lokokti:1 ling-vachan:1 karak:1 vakya-shuddhi:2 vartani:2 vakyansh-ek-shabd:2 anekarthi:1 alankar:1 ras:1 sahitya:2");
const UP_GK = [
  ...w("ga", "current-affairs:4 static-gk:2 state-gk:4 sports:1 awards:1 schemes:1"),
  ...w("history", "ancient:1 medieval:1 freedom-struggle:2"),
  ...w("polity", "constitution:2 fundamental-rights:1"),
  ...w("geography", "indian:2 environment:1"),
  ...w("economy", "basics:1"),
  ...w("science", "physics:1 chemistry:1 biology:1"),
  ...w("computer", "fundamentals:1"),
];
const UPSC_GS = [
  ...w("history", "ancient:2 medieval:2 modern:4 freedom-struggle:3"),
  ...w("ga", "art-culture:3 current-affairs:6 schemes:2 organisations:2"),
  ...w("polity", "constitution:3 fundamental-rights:3 parliament:2 executive:2 judiciary:2 local-govt:1"),
  ...w("geography", "physical:3 indian:4 world:2 environment:7"),
  ...w("economy", "basics:4 banking:3 budget:3 planning:3"),
  ...w("science", "sci-tech:5 biology:2 physics:1 chemistry:1"),
];
const CSAT = [
  ...w("english", "reading-comprehension:10"),
  ...w("quant", "number-system:3 percentage:2 ratio-proportion:2 average:1 time-work:1 speed-distance:2 data-interpretation:2 probability:2 algebra:1"),
  ...w("reasoning", "syllogism:2 statement-conclusion:2 blood-relation:1 direction:1 seating-arrangement:2 puzzle:2 data-sufficiency:2 number-series:1 calendar-clock:1"),
];
const CDP = w("cdp", "development:6 learning-theories:8 inclusive:5 intelligence:5 assessment:6");
const HINDI_TEACHING = [...w("hindi", "gadyansh:6 sandhi:2 samas:2 paryayvachi:2 vilom:2 muhavare:2 vakya-shuddhi:2 alankar:1 ras:1 sahitya:2"), ...w("hindi", "hindi-pedagogy:8")];
const ENGLISH_TEACHING = [...w("english", "reading-comprehension:8 grammar:4 synonyms:2 antonyms:2 idioms:2 voice:1 narration:1"), ...w("english", "english-pedagogy:10")];
const MATHS_TEACHING = [...w("quant", "number-system:4 simplification:2 hcf-lcm:2 percentage:2 ratio-proportion:2 average:1 geometry:3 mensuration:3 data-interpretation:1 time-work:1 profit-loss:1"), ...w("maths", "maths-pedagogy:8")];
const EVS_TEACHING = [...w("evs", "family:5 food-water:6 plants-animals:6"), ...w("geography", "environment:3"), ...w("evs", "evs-pedagogy:10")];
const MATHS_SCIENCE_TEACHING = [...w("quant", "number-system:4 algebra:4 geometry:4 mensuration:3 data-interpretation:2 percentage:2 ratio-proportion:2"), ...w("maths", "maths-pedagogy:9"), ...w("science", "physics:6 chemistry:5 biology:6 science-pedagogy:9")];
const AFCAT_REASONING = w("reasoning", "analogy:3 classification:3 number-series:2 coding-decoding:2 military-aptitude:6 embedded-figure:2 mirror-water:2 paper-folding:2 counting-figures:2 figure-series:2 figure-classification:1 data-sufficiency:1");
const NDA_MATHS = w("maths", "algebra:4 matrices:2 trigonometry:3 coordinate-geometry:3 calculus:5 vectors:2 statistics-probability:3");

// ---------------------------------------------------------------- strategy templates (bilingual)
const STRATEGY: Record<ExamCategory, { en: string[]; hi: string[] }> = {
  ssc: {
    en: [
      "Learn the exact pattern first: every section carries equal weight, so no section can be skipped.",
      "Quant: master arithmetic (percentage, ratio, profit-loss) before advanced maths; then algebra, geometry and trigonometry identities.",
      "Reasoning: daily 30–40 mixed questions; non-verbal (mirror, paper folding, figure counting) is quick scoring.",
      "English: read one editorial a day, keep a vocabulary + idioms notebook, and practise cloze tests and error spotting.",
      "GA: static GK + last 6–8 months of current affairs; revise science and polity from NCERT-level notes.",
      "Take at least 2 full mocks a week, analyse every wrong answer, and keep accuracy above 85% because of negative marking.",
    ],
    hi: [
      "सबसे पहले सही पैटर्न समझें: हर सेक्शन के अंक बराबर हैं, इसलिए कोई सेक्शन छोड़ा नहीं जा सकता।",
      "गणित: पहले अंकगणित (प्रतिशत, अनुपात, लाभ-हानि) पक्का करें, फिर बीजगणित, ज्यामिति व त्रिकोणमिति के सूत्र।",
      "रीजनिंग: रोज़ 30–40 मिश्रित प्रश्न; नॉन-वर्बल (दर्पण प्रतिबिंब, कागज़ मोड़ना, आकृति गिनती) जल्दी अंक देते हैं।",
      "अंग्रेज़ी: रोज़ एक संपादकीय पढ़ें, शब्दावली व मुहावरों की कॉपी बनाएँ, क्लोज़ टेस्ट व त्रुटि पहचान का अभ्यास करें।",
      "सामान्य जागरूकता: स्थैतिक GK + पिछले 6–8 महीने की करंट अफेयर्स; विज्ञान व राजव्यवस्था NCERT स्तर से दोहराएँ।",
      "हफ़्ते में कम से कम 2 फुल मॉक दें, हर गलत उत्तर का विश्लेषण करें; नेगेटिव मार्किंग के कारण सटीकता 85% से ऊपर रखें।",
    ],
  },
  railway: {
    en: [
      "General Science (Class 10 NCERT Physics, Chemistry, Biology) is the biggest differentiator — finish NCERT first.",
      "Maths is arithmetic-heavy: percentage, ratio, time-work, speed-distance, SI/CI, mensuration.",
      "Reasoning: analogy, series, coding, syllogism, Venn diagrams — speed comes from daily timed sets.",
      "GA: railway-specific facts, current affairs of the last year, static GK and basic computer knowledge.",
      "Negative marking is 1/3 per wrong answer: attempt only when you can eliminate at least two options.",
    ],
    hi: [
      "सामान्य विज्ञान (कक्षा 10 NCERT भौतिकी, रसायन, जीव विज्ञान) सबसे ज़्यादा अंतर पैदा करता है — पहले NCERT पूरी करें।",
      "गणित अंकगणित-प्रधान है: प्रतिशत, अनुपात, समय-कार्य, चाल-दूरी, ब्याज, क्षेत्रमिति।",
      "रीजनिंग: सादृश्यता, श्रृंखला, कोडिंग, सिलोजिज़्म, वेन आरेख — गति रोज़ समयबद्ध अभ्यास से आती है।",
      "सामान्य जागरूकता: रेलवे से जुड़े तथ्य, पिछले एक साल की करंट अफेयर्स, स्थैतिक GK व कंप्यूटर की मूल बातें।",
      "हर गलत उत्तर पर 1/3 अंक कटता है: तभी उत्तर दें जब कम से कम दो विकल्प हटा सकें।",
    ],
  },
  banking: {
    en: [
      "Prelims has sectional timing (20 minutes each in most exams): practise every section with a stopwatch.",
      "Quant: simplification, approximation, number series and DI are fast marks — aim to finish them in 10 minutes.",
      "Reasoning: puzzles and seating arrangement are about 50% of the section; do 5 new puzzles every day.",
      "English: reading comprehension and cloze test dominate; read business news and editorials daily.",
      "Clear sectional cut-offs first, then push the overall score; do not chase one section only.",
    ],
    hi: [
      "प्रीलिम्स में सेक्शनल टाइमिंग होती है (अधिकतर परीक्षाओं में हर सेक्शन 20 मिनट): हर सेक्शन स्टॉपवॉच के साथ हल करें।",
      "गणित: सरलीकरण, सन्निकटन, संख्या श्रृंखला व DI जल्दी अंक देते हैं — इन्हें 10 मिनट में पूरा करने का लक्ष्य रखें।",
      "रीजनिंग: पहेली व बैठक व्यवस्था सेक्शन का लगभग आधा हिस्सा हैं; रोज़ 5 नई पहेलियाँ हल करें।",
      "अंग्रेज़ी: अपठित गद्यांश व क्लोज़ टेस्ट सबसे अहम; रोज़ बिज़नेस न्यूज़ व संपादकीय पढ़ें।",
      "पहले सेक्शनल कट-ऑफ़ पार करें, फिर कुल स्कोर बढ़ाएँ; केवल एक सेक्शन पर निर्भर न रहें।",
    ],
  },
  insurance: {
    en: [
      "Pattern is close to bank prelims with sectional timing; reasoning and quant decide the merit.",
      "English is often qualifying — clear it safely, but invest most time in reasoning and quant.",
      "Add insurance and financial awareness (IRDAI, LIC facts, policy terms) for the mains stage.",
      "Take sectional mocks daily and full mocks twice a week.",
    ],
    hi: [
      "पैटर्न बैंक प्रीलिम्स जैसा है, सेक्शनल टाइमिंग के साथ; मेरिट रीजनिंग व गणित से बनती है।",
      "अंग्रेज़ी अक्सर क्वालिफ़ाइंग होती है — सुरक्षित पास करें, पर ज़्यादा समय रीजनिंग व गणित को दें।",
      "मेन्स के लिए बीमा व वित्तीय जागरूकता (IRDAI, LIC तथ्य, पॉलिसी शब्दावली) जोड़ें।",
      "रोज़ सेक्शनल मॉक और हफ़्ते में दो बार फुल मॉक दें।",
    ],
  },
  upsc: {
    en: [
      "Build the base from NCERTs (Class 6–12), then standard books for polity, economy, history and geography.",
      "Environment, polity and current affairs carry a large share — read one national newspaper daily and make notes.",
      "Practise elimination: UPSC options are close; negative marking is 1/3 of the marks of the question.",
      "Never ignore CSAT: it is qualifying (33%) but has eliminated many aspirants; do one CSAT set every week.",
      "Solve the last 10 years of papers to understand the type of questions, then take full-length mocks.",
    ],
    hi: [
      "NCERT (कक्षा 6–12) से आधार बनाएँ, फिर राजव्यवस्था, अर्थव्यवस्था, इतिहास व भूगोल की मानक पुस्तकें।",
      "पर्यावरण, राजव्यवस्था व करंट अफेयर्स का बड़ा हिस्सा होता है — रोज़ एक राष्ट्रीय अख़बार पढ़ें और नोट्स बनाएँ।",
      "विकल्प हटाने (elimination) का अभ्यास करें; गलत उत्तर पर प्रश्न के अंकों का 1/3 कटता है।",
      "CSAT को कभी नज़रअंदाज़ न करें: यह क्वालिफ़ाइंग (33%) है पर कई अभ्यर्थी इसी में रुक जाते हैं; हर हफ़्ते एक CSAT सेट दें।",
      "पिछले 10 वर्षों के प्रश्नपत्र हल करें ताकि प्रश्नों का प्रकार समझ आए, फिर फुल-लेंथ मॉक दें।",
    ],
  },
  defence: {
    en: [
      "Each paper is timed separately — practise each paper at its own duration.",
      "Maths/Numerical: speed with accuracy; negative marking is heavy, so avoid blind guesses.",
      "English: vocabulary, comprehension and grammar are scoring with daily reading.",
      "GK: history, geography, science and defence current affairs (exercises, appointments, equipment).",
      "Start SSB/physical preparation in parallel; the written exam is only the first stage.",
    ],
    hi: [
      "हर पेपर का समय अलग होता है — हर पेपर का अभ्यास उसी अवधि में करें।",
      "गणित/संख्यात्मक: सटीकता के साथ गति; नेगेटिव मार्किंग अधिक है, अंदाज़े से उत्तर न दें।",
      "अंग्रेज़ी: रोज़ पढ़ने से शब्दावली, गद्यांश व व्याकरण में अच्छे अंक आते हैं।",
      "GK: इतिहास, भूगोल, विज्ञान व रक्षा से जुड़ी करंट अफेयर्स (सैन्य अभ्यास, नियुक्तियाँ, उपकरण)।",
      "SSB/शारीरिक तैयारी साथ-साथ शुरू करें; लिखित परीक्षा केवल पहला चरण है।",
    ],
  },
  up: {
    en: [
      "Uttar Pradesh GK (history, geography, schemes, culture of UP) appears in almost every UP exam — keep separate notes.",
      "General Hindi is scoring: sandhi, samas, muhavare, paryayvachi, vilom and Hindi literature basics.",
      "Read UP-specific current affairs (budget, schemes, appointments) for the last 6–12 months.",
      "Practise on OMR-style full papers to build speed for the 2-hour pen-and-paper format.",
    ],
    hi: [
      "उत्तर प्रदेश GK (यूपी का इतिहास, भूगोल, योजनाएँ, संस्कृति) लगभग हर यूपी परीक्षा में आता है — अलग नोट्स बनाएँ।",
      "सामान्य हिंदी अंक दिलाती है: संधि, समास, मुहावरे, पर्यायवाची, विलोम व हिंदी साहित्य की मूल बातें।",
      "पिछले 6–12 महीनों की यूपी से जुड़ी करंट अफेयर्स (बजट, योजनाएँ, नियुक्तियाँ) पढ़ें।",
      "2 घंटे की ऑफ़लाइन परीक्षा की गति के लिए OMR जैसे फुल पेपर का अभ्यास करें।",
    ],
  },
  teaching: {
    en: [
      "Child Development & Pedagogy decides the result: learn Piaget, Vygotsky, Kohlberg, Bruner and inclusive education thoroughly.",
      "Every subject has a pedagogy part — learn the teaching method, not just the content.",
      "There is usually no negative marking in TETs: attempt every question.",
      "Read NCF 2005 / NEP 2020 key ideas; many questions test the learner-centred approach.",
    ],
    hi: [
      "बाल विकास व शिक्षाशास्त्र से परिणाम तय होता है: पियाजे, वायगोत्स्की, कोहलबर्ग, ब्रूनर व समावेशी शिक्षा अच्छी तरह पढ़ें।",
      "हर विषय में शिक्षाशास्त्र भाग होता है — केवल विषय-वस्तु नहीं, पढ़ाने की विधि भी सीखें।",
      "TET में आमतौर पर नेगेटिव मार्किंग नहीं होती: हर प्रश्न का उत्तर दें।",
      "NCF 2005 / NEP 2020 के मुख्य विचार पढ़ें; कई प्रश्न बाल-केंद्रित शिक्षण पर होते हैं।",
    ],
  },
  police: {
    en: [
      "Balance all four areas: GK, Hindi, numerical ability and reasoning carry similar weight.",
      "Your state's GK and current affairs are high-yield — keep a one-page sheet per month.",
      "Hindi grammar from a standard book gives quick, reliable marks.",
      "Prepare for the physical test in parallel; written marks alone do not decide selection.",
    ],
    hi: [
      "चारों भाग संतुलित रखें: GK, हिंदी, संख्यात्मक योग्यता व रीजनिंग के अंक लगभग बराबर होते हैं।",
      "अपने राज्य का GK व करंट अफेयर्स बहुत महत्वपूर्ण है — हर महीने की एक पेज की शीट बनाएँ।",
      "किसी मानक पुस्तक से हिंदी व्याकरण जल्दी व पक्के अंक देता है।",
      "शारीरिक परीक्षा की तैयारी साथ-साथ करें; केवल लिखित अंक से चयन तय नहीं होता।",
    ],
  },
};

interface Def extends Omit<ExamDef, "strategyEn" | "strategyHi" | "durationMin"> {
  durationMin?: number;
  tipsEn?: string[];
  tipsHi?: string[];
}

function exam(d: Def): ExamDef {
  const base = STRATEGY[d.category];
  const durationMin = d.durationMin ?? (d.papers ?? []).reduce((s, p) => s + p.timeMin, 0);
  const { tipsEn, tipsHi, ...rest } = d;
  return {
    ...rest,
    durationMin,
    strategyEn: [...(tipsEn ?? []), ...base.en],
    strategyHi: [...(tipsHi ?? []), ...base.hi],
  };
}

/** Each section timed on its own (IBPS/SBI/RBI/LIC prelims: 20 min per section). */
function perSection(sections: ExamSection[], minutes: number[]): ExamPaper[] {
  return sections.map((s, i) => ({ id: s.id, name: s.name, nameHi: s.nameHi, timeMin: minutes[i] ?? 20, sectionIds: [s.id] }));
}

// ---------------------------------------------------------------- SSC
const sscCglSections = [
  sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 25, 2, 0.5, SSC_REASONING),
  sec("ga", "General Awareness", "सामान्य जागरूकता", 25, 2, 0.5, GA_MIX),
  sec("quant", "Quantitative Aptitude", "संख्यात्मक अभियोग्यता", 25, 2, 0.5, SSC_QUANT),
  sec("english", "English Comprehension", "अंग्रेज़ी बोध", 25, 2, 0.5, SSC_ENGLISH),
];

const bankPrelims = (english: number, quant: number, reasoning: number) => [
  sec("english", "English Language", "अंग्रेज़ी भाषा", english, 1, 0.25, BANK_ENGLISH),
  sec("quant", "Quantitative Aptitude", "संख्यात्मक अभियोग्यता", quant, 1, 0.25, BANK_QUANT),
  sec("reasoning", "Reasoning Ability", "तर्कशक्ति", reasoning, 1, 0.25, BANK_REASONING),
];

const ibpsPoSecs = bankPrelims(30, 35, 35);
const numerical = (secs: ExamSection[]) =>
  secs.map((s) => (s.id === "quant" ? { ...s, name: "Numerical Ability", nameHi: "संख्यात्मक योग्यता" } : s));
const ibpsClerkSecs = numerical(bankPrelims(30, 35, 35));
const sbiPoSecs = bankPrelims(30, 35, 35);
const sbiClerkSecs = numerical(bankPrelims(30, 35, 35));
const rbiAsstSecs = numerical(bankPrelims(30, 35, 35));
const licAaoSecs = [
  sec("reasoning", "Reasoning Ability", "तर्कशक्ति", 35, 1, 0.25, BANK_REASONING),
  sec("quant", "Quantitative Aptitude", "संख्यात्मक अभियोग्यता", 35, 1, 0.25, BANK_QUANT),
  sec("english", "English Language (qualifying)", "अंग्रेज़ी भाषा (क्वालिफ़ाइंग)", 30, 1, 0.25, BANK_ENGLISH, { qualifying: true }),
];
const licAdoSecs = [
  sec("reasoning", "Reasoning Ability", "तर्कशक्ति", 35, 1, 0.25, BANK_REASONING),
  sec("quant", "Numerical Ability", "संख्यात्मक योग्यता", 35, 1, 0.25, BANK_QUANT),
  sec("english", "English Language", "अंग्रेज़ी भाषा", 30, 1, 0.25, BANK_ENGLISH),
];

const upscGs = sec("gs1", "General Studies Paper I", "सामान्य अध्ययन प्रश्नपत्र I", 100, 2, round2(2 / 3), UPSC_GS);
const upscCsat = sec("csat", "CSAT (Paper II, qualifying 33%)", "सीसैट (प्रश्नपत्र II, क्वालिफ़ाइंग 33%)", 80, 2.5, round2(2.5 / 3), CSAT, { qualifying: true });

const cdsEnglish = sec("english", "English", "अंग्रेज़ी", 120, round2(100 / 120), round2(100 / 120 / 3), w("english", "reading-comprehension:6 error-spotting:4 fill-blanks:4 synonyms:3 antonyms:3 idioms:2 para-jumbles:3 sentence-improvement:3 spelling:1 one-word:1"));
const cdsGk = sec("gk", "General Knowledge", "सामान्य ज्ञान", 120, round2(100 / 120), round2(100 / 120 / 3), [...GA_MIX, ...w("ga", "defence:3")]);
const cdsMaths = sec("maths", "Elementary Mathematics", "प्रारंभिक गणित", 100, 1, round2(1 / 3), [...SSC_QUANT, ...w("quant", "statistics:2")]);

const ndaMaths = sec("maths", "Mathematics", "गणित", 120, 2.5, round2(2.5 / 3), NDA_MATHS);
const ndaEnglish = sec("gat-english", "GAT Part A: English", "GAT भाग A: अंग्रेज़ी", 50, 4, round2(4 / 3), w("english", "reading-comprehension:3 error-spotting:2 fill-blanks:2 synonyms:2 antonyms:2 idioms:1 sentence-improvement:1 grammar:2"));
const ndaGk = sec("gat-gk", "GAT Part B: General Knowledge", "GAT भाग B: सामान्य ज्ञान", 100, 4, round2(4 / 3), [
  ...w("science", "physics:25 chemistry:15 biology:6 sci-tech:4"),
  ...w("history", "ancient:4 medieval:4 modern:6 freedom-struggle:6"),
  ...w("geography", "physical:8 indian:8 world:4"),
  ...w("ga", "current-affairs:7 defence:3"),
], { syllabusExtra: ["Distribution (by marks): Physics 100, Chemistry 60, General Science 40, History & Freedom Movement 80, Geography 80, Current Events 40"], syllabusExtraHi: ["अंक वितरण: भौतिकी 100, रसायन 60, सामान्य विज्ञान 40, इतिहास व स्वतंत्रता आंदोलन 80, भूगोल 80, समसामयिक घटनाएँ 40"] });

const ctet1 = [
  sec("cdp", "Child Development & Pedagogy", "बाल विकास व शिक्षाशास्त्र", 30, 1, 0, CDP),
  sec("lang1", "Language I (Hindi)", "भाषा I (हिंदी)", 30, 1, 0, HINDI_TEACHING),
  sec("lang2", "Language II (English)", "भाषा II (अंग्रेज़ी)", 30, 1, 0, ENGLISH_TEACHING),
  sec("maths", "Mathematics", "गणित", 30, 1, 0, MATHS_TEACHING),
  sec("evs", "Environmental Studies", "पर्यावरण अध्ययन", 30, 1, 0, EVS_TEACHING),
];
const ctet2 = [
  sec("cdp", "Child Development & Pedagogy", "बाल विकास व शिक्षाशास्त्र", 30, 1, 0, CDP),
  sec("lang1", "Language I (Hindi)", "भाषा I (हिंदी)", 30, 1, 0, HINDI_TEACHING),
  sec("lang2", "Language II (English)", "भाषा II (अंग्रेज़ी)", 30, 1, 0, ENGLISH_TEACHING),
  sec("maths-science", "Mathematics & Science", "गणित व विज्ञान", 60, 1, 0, MATHS_SCIENCE_TEACHING, {
    syllabusExtra: ["Social Studies teachers take a 60-question Social Studies section instead"],
    syllabusExtraHi: ["सामाजिक अध्ययन के शिक्षक इसके स्थान पर 60 प्रश्नों का सामाजिक अध्ययन खंड देते हैं"],
  }),
];

export const EXAMS: ExamDef[] = [
  exam({
    slug: "ssc-cgl", name: "SSC CGL (Tier-I)", nameHi: "एसएससी सीजीएल (टियर-I)", short: "CGL", category: "ssc",
    body: "Staff Selection Commission", stage: "Tier-I · Computer Based Exam", stageHi: "टियर-I · कंप्यूटर आधारित परीक्षा",
    officialSite: "https://ssc.gov.in", durationMin: 60, level: "Graduate", sections: sscCglSections, patternBasis: "official",
    keywords: ["cgl", "combined graduate level", "ssc"], popular: true,
    tipsEn: ["Tier-I is qualifying for Tier-II; a strong Tier-I score still improves your confidence and normalisation buffer."],
    tipsHi: ["टियर-I, टियर-II के लिए क्वालिफ़ाइंग है; फिर भी अच्छा स्कोर आत्मविश्वास व नॉर्मलाइज़ेशन में मदद करता है।"],
  }),
  exam({
    slug: "ssc-chsl", name: "SSC CHSL (Tier-I)", nameHi: "एसएससी सीएचएसएल (टियर-I)", short: "CHSL", category: "ssc",
    body: "Staff Selection Commission", stage: "Tier-I · Computer Based Exam", stageHi: "टियर-I · कंप्यूटर आधारित परीक्षा",
    officialSite: "https://ssc.gov.in", durationMin: 60, level: "12th", patternBasis: "official", popular: true,
    sections: [
      sec("english", "English Language", "अंग्रेज़ी भाषा", 25, 2, 0.5, SSC_ENGLISH),
      sec("reasoning", "General Intelligence", "सामान्य बुद्धि", 25, 2, 0.5, SSC_REASONING),
      sec("quant", "Quantitative Aptitude (Basic Arithmetic)", "संख्यात्मक अभियोग्यता", 25, 2, 0.5, BASIC_QUANT),
      sec("ga", "General Awareness", "सामान्य जागरूकता", 25, 2, 0.5, GA_MIX),
    ],
    keywords: ["chsl", "ldc", "deo", "12th level"],
  }),
  exam({
    slug: "ssc-mts", name: "SSC MTS & Havaldar", nameHi: "एसएससी एमटीएस व हवलदार", short: "MTS", category: "ssc",
    body: "Staff Selection Commission", stage: "Computer Based Exam (2 sessions)", stageHi: "कंप्यूटर आधारित परीक्षा (2 सत्र)",
    officialSite: "https://ssc.gov.in", level: "10th", patternBasis: "official", popular: true,
    sections: [
      sec("quant", "Numerical & Mathematical Ability", "संख्यात्मक व गणितीय योग्यता", 20, 3, 0, BASIC_QUANT),
      sec("reasoning", "Reasoning Ability & Problem Solving", "तर्कशक्ति व समस्या समाधान", 20, 3, 0, BASIC_REASONING),
      sec("ga", "General Awareness", "सामान्य जागरूकता", 25, 3, 1, GA_MIX),
      sec("english", "English Language & Comprehension", "अंग्रेज़ी भाषा व बोध", 25, 3, 1, SSC_ENGLISH),
    ],
    papers: [
      { id: "s1", name: "Session I (no negative marking)", nameHi: "सत्र I (नेगेटिव मार्किंग नहीं)", timeMin: 45, sectionIds: ["quant", "reasoning"] },
      { id: "s2", name: "Session II (−1 per wrong)", nameHi: "सत्र II (गलत पर −1)", timeMin: 45, sectionIds: ["ga", "english"] },
    ],
    patternNote: "Session I has no negative marking; Session II deducts 1 mark per wrong answer.",
    patternNoteHi: "सत्र I में नेगेटिव मार्किंग नहीं है; सत्र II में हर गलत उत्तर पर 1 अंक कटता है।",
    keywords: ["mts", "multi tasking", "havaldar", "10th level"],
  }),
  exam({
    slug: "ssc-gd", name: "SSC GD Constable", nameHi: "एसएससी जीडी कांस्टेबल", short: "GD", category: "ssc",
    body: "Staff Selection Commission", stage: "Computer Based Exam", stageHi: "कंप्यूटर आधारित परीक्षा",
    officialSite: "https://ssc.gov.in", durationMin: 60, level: "10th", patternBasis: "official", popular: true,
    sections: [
      sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 20, 2, 0.25, BASIC_REASONING),
      sec("ga", "General Knowledge & General Awareness", "सामान्य ज्ञान व जागरूकता", 20, 2, 0.25, GA_MIX),
      sec("quant", "Elementary Mathematics", "प्रारंभिक गणित", 20, 2, 0.25, BASIC_QUANT),
      sec("hindi", "English / Hindi", "अंग्रेज़ी / हिंदी", 20, 2, 0.25, HINDI_GENERAL, {
        syllabusExtra: ["Candidates choose English or Hindi for this section; the mock uses Hindi"],
        syllabusExtraHi: ["इस खंड में अंग्रेज़ी या हिंदी में से एक चुनना होता है; मॉक में हिंदी है"],
      }),
    ],
    keywords: ["gd", "constable", "capf", "bsf", "crpf", "cisf"],
  }),
  exam({
    slug: "ssc-cpo", name: "SSC CPO SI (Paper-I)", nameHi: "एसएससी सीपीओ एसआई (पेपर-I)", short: "CPO", category: "ssc",
    body: "Staff Selection Commission", stage: "Paper-I · Computer Based Exam", stageHi: "पेपर-I · कंप्यूटर आधारित परीक्षा",
    officialSite: "https://ssc.gov.in", durationMin: 120, level: "Graduate", patternBasis: "official",
    sections: [
      sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 50, 1, 0.25, SSC_REASONING),
      sec("ga", "General Knowledge & General Awareness", "सामान्य ज्ञान व जागरूकता", 50, 1, 0.25, GA_MIX),
      sec("quant", "Quantitative Aptitude", "संख्यात्मक अभियोग्यता", 50, 1, 0.25, SSC_QUANT),
      sec("english", "English Comprehension", "अंग्रेज़ी बोध", 50, 1, 0.25, SSC_ENGLISH),
    ],
    keywords: ["cpo", "sub inspector", "delhi police si", "capf si"],
  }),
  exam({
    slug: "ssc-steno", name: "SSC Stenographer Grade C & D", nameHi: "एसएससी स्टेनोग्राफ़र ग्रेड C व D", short: "Steno", category: "ssc",
    body: "Staff Selection Commission", stage: "Computer Based Exam", stageHi: "कंप्यूटर आधारित परीक्षा",
    officialSite: "https://ssc.gov.in", durationMin: 120, level: "12th", patternBasis: "official",
    sections: [
      sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 50, 1, 0.25, SSC_REASONING),
      sec("ga", "General Awareness", "सामान्य जागरूकता", 50, 1, 0.25, GA_MIX),
      sec("english", "English Language & Comprehension", "अंग्रेज़ी भाषा व बोध", 100, 1, 0.25, SSC_ENGLISH),
    ],
    tipsEn: ["English is half the paper — it decides your rank. Practise shorthand/skill test separately."],
    tipsHi: ["अंग्रेज़ी आधा पेपर है — रैंक यही तय करती है। शॉर्टहैंड/स्किल टेस्ट का अभ्यास अलग से करें।"],
    keywords: ["steno", "stenographer", "shorthand"],
  }),
  // ---------------------------------------------------------------- Railway
  exam({
    slug: "rrb-ntpc", name: "RRB NTPC (CBT-1)", nameHi: "आरआरबी एनटीपीसी (CBT-1)", short: "NTPC", category: "railway",
    body: "Railway Recruitment Boards", stage: "CBT-1", stageHi: "सीबीटी-1",
    officialSite: "https://www.rrbapply.gov.in", durationMin: 90, level: "12th", patternBasis: "official", popular: true,
    sections: [
      sec("quant", "Mathematics", "गणित", 30, 1, round2(1 / 3), BASIC_QUANT),
      sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 30, 1, round2(1 / 3), SSC_REASONING),
      sec("ga", "General Awareness", "सामान्य जागरूकता", 40, 1, round2(1 / 3), [...RRB_GA, ...w("science", "physics:2 chemistry:2 biology:2")]),
    ],
    keywords: ["ntpc", "railway", "non technical", "station master", "goods guard"],
  }),
  exam({
    slug: "rrb-group-d", name: "RRB Group D (Level 1)", nameHi: "आरआरबी ग्रुप डी (लेवल 1)", short: "Group D", category: "railway",
    body: "Railway Recruitment Boards", stage: "Computer Based Test", stageHi: "कंप्यूटर आधारित परीक्षा",
    officialSite: "https://www.rrbapply.gov.in", durationMin: 90, level: "10th", patternBasis: "official", popular: true,
    sections: [
      sec("quant", "Mathematics", "गणित", 25, 1, round2(1 / 3), BASIC_QUANT),
      sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 30, 1, round2(1 / 3), BASIC_REASONING),
      sec("science", "General Science", "सामान्य विज्ञान", 25, 1, round2(1 / 3), SCIENCE_10),
      sec("ga", "General Awareness & Current Affairs", "सामान्य जागरूकता व करंट अफेयर्स", 20, 1, round2(1 / 3), RRB_GA),
    ],
    keywords: ["group d", "level 1", "track maintainer", "railway"],
  }),
  exam({
    slug: "rrb-alp", name: "RRB ALP (CBT-1)", nameHi: "आरआरबी एएलपी (CBT-1)", short: "ALP", category: "railway",
    body: "Railway Recruitment Boards", stage: "CBT-1 (screening)", stageHi: "सीबीटी-1 (स्क्रीनिंग)",
    officialSite: "https://www.rrbapply.gov.in", durationMin: 60, level: "10th", patternBasis: "indicative",
    sections: [
      sec("quant", "Mathematics", "गणित", 25, 1, round2(1 / 3), BASIC_QUANT),
      sec("reasoning", "Mental Ability", "मानसिक क्षमता", 25, 1, round2(1 / 3), BASIC_REASONING),
      sec("science", "General Science (Class 10)", "सामान्य विज्ञान (कक्षा 10)", 25, 1, round2(1 / 3), SCIENCE_10),
    ],
    patternNote: "CEN 01/2026: 75 questions, 60 minutes, 1/3 negative; the notice gives no subject-wise split and General Awareness was removed from CBT-1. The 25/25/25 split here is indicative.",
    patternNoteHi: "CEN 01/2026: 75 प्रश्न, 60 मिनट, 1/3 नेगेटिव; विषयवार विभाजन नहीं दिया गया और CBT-1 से सामान्य जागरूकता हटा दी गई है। यहाँ 25/25/25 विभाजन सांकेतिक है।",
    keywords: ["alp", "loco pilot", "technician", "railway"],
  }),
  exam({
    slug: "rrb-je", name: "RRB JE (CBT-1)", nameHi: "आरआरबी जेई (CBT-1)", short: "JE", category: "railway",
    body: "Railway Recruitment Boards", stage: "CBT-1", stageHi: "सीबीटी-1",
    officialSite: "https://www.rrbapply.gov.in", durationMin: 90, level: "Graduate", patternBasis: "official",
    sections: [
      sec("quant", "Mathematics", "गणित", 30, 1, round2(1 / 3), SSC_QUANT),
      sec("reasoning", "General Intelligence & Reasoning", "सामान्य बुद्धि व तर्कशक्ति", 25, 1, round2(1 / 3), SSC_REASONING),
      sec("ga", "General Awareness", "सामान्य जागरूकता", 15, 1, round2(1 / 3), RRB_GA),
      sec("science", "General Science", "सामान्य विज्ञान", 30, 1, round2(1 / 3), SCIENCE_10),
    ],
    keywords: ["je", "junior engineer", "railway", "dms", "cma"],
  }),
  // ---------------------------------------------------------------- Banking
  exam({
    slug: "ibps-po", name: "IBPS PO (Prelims)", nameHi: "आईबीपीएस पीओ (प्रारंभिक)", short: "IBPS PO", category: "banking",
    body: "Institute of Banking Personnel Selection", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://www.ibps.in", level: "Graduate", patternBasis: "official", popular: true,
    sections: ibpsPoSecs, papers: perSection(ibpsPoSecs, [20, 20, 20]),
    keywords: ["ibps", "po", "probationary officer", "bank"],
  }),
  exam({
    slug: "ibps-clerk", name: "IBPS Clerk (Prelims)", nameHi: "आईबीपीएस क्लर्क (प्रारंभिक)", short: "IBPS Clerk", category: "banking",
    body: "Institute of Banking Personnel Selection", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://www.ibps.in", level: "Graduate", patternBasis: "official",
    sections: ibpsClerkSecs,
    papers: perSection(ibpsClerkSecs, [20, 20, 20]),
    keywords: ["ibps", "clerk", "csa", "bank"],
  }),
  exam({
    slug: "ibps-rrb-po", name: "IBPS RRB PO (Officer Scale-I Prelims)", nameHi: "आईबीपीएस आरआरबी पीओ (ऑफ़िसर स्केल-I)", short: "RRB PO", category: "banking",
    body: "Institute of Banking Personnel Selection", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://www.ibps.in", durationMin: 45, level: "Graduate", patternBasis: "official",
    sections: [
      sec("reasoning", "Reasoning", "तर्कशक्ति", 40, 1, 0.25, BANK_REASONING),
      sec("quant", "Quantitative Aptitude", "संख्यात्मक अभियोग्यता", 40, 1, 0.25, BANK_QUANT),
    ],
    keywords: ["rrb po", "gramin bank", "officer scale 1", "ibps rrb"],
  }),
  exam({
    slug: "ibps-rrb-clerk", name: "IBPS RRB Clerk (Office Assistant Prelims)", nameHi: "आईबीपीएस आरआरबी क्लर्क (ऑफ़िस असिस्टेंट)", short: "RRB Clerk", category: "banking",
    body: "Institute of Banking Personnel Selection", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://www.ibps.in", durationMin: 45, level: "Graduate", patternBasis: "official",
    sections: [
      sec("reasoning", "Reasoning", "तर्कशक्ति", 40, 1, 0.25, BANK_REASONING),
      sec("quant", "Numerical Ability", "संख्यात्मक योग्यता", 40, 1, 0.25, BANK_QUANT),
    ],
    keywords: ["rrb clerk", "office assistant", "gramin bank", "ibps rrb"],
  }),
  exam({
    slug: "sbi-po", name: "SBI PO (Prelims)", nameHi: "एसबीआई पीओ (प्रारंभिक)", short: "SBI PO", category: "banking",
    body: "State Bank of India", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://sbi.co.in/web/careers", level: "Graduate", patternBasis: "official", popular: true,
    sections: sbiPoSecs, papers: perSection(sbiPoSecs, [20, 20, 20]),
    keywords: ["sbi", "po", "state bank"],
  }),
  exam({
    slug: "sbi-clerk", name: "SBI Clerk / Junior Associate (Prelims)", nameHi: "एसबीआई क्लर्क / जूनियर एसोसिएट", short: "SBI Clerk", category: "banking",
    body: "State Bank of India", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://sbi.co.in/web/careers", level: "Graduate", patternBasis: "official",
    sections: sbiClerkSecs,
    papers: perSection(sbiClerkSecs, [20, 20, 20]),
    keywords: ["sbi", "clerk", "junior associate"],
  }),
  exam({
    slug: "rbi-assistant", name: "RBI Assistant (Prelims)", nameHi: "आरबीआई असिस्टेंट (प्रारंभिक)", short: "RBI Asst", category: "banking",
    body: "Reserve Bank of India", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://opportunities.rbi.org.in", level: "Graduate", patternBasis: "official",
    sections: rbiAsstSecs,
    papers: perSection(rbiAsstSecs, [20, 20, 20]),
    keywords: ["rbi", "assistant", "reserve bank"],
  }),
  // ---------------------------------------------------------------- Insurance
  exam({
    slug: "lic-aao", name: "LIC AAO (Prelims)", nameHi: "एलआईसी एएओ (प्रारंभिक)", short: "LIC AAO", category: "insurance",
    body: "Life Insurance Corporation of India", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://licindia.in/careers", level: "Graduate", patternBasis: "official",
    sections: licAaoSecs, papers: perSection(licAaoSecs, [20, 20, 20]),
    patternNote: "English is qualifying; merit is drawn from Reasoning + Quant.",
    patternNoteHi: "अंग्रेज़ी क्वालिफ़ाइंग है; मेरिट रीजनिंग + गणित से बनती है।",
    keywords: ["lic", "aao", "assistant administrative officer", "insurance"],
  }),
  exam({
    slug: "lic-ado", name: "LIC ADO (Prelims)", nameHi: "एलआईसी एडीओ (प्रारंभिक)", short: "LIC ADO", category: "insurance",
    body: "Life Insurance Corporation of India", stage: "Preliminary Exam", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://licindia.in/careers", level: "Graduate", patternBasis: "official",
    sections: licAdoSecs, papers: perSection(licAdoSecs, [20, 20, 20]),
    keywords: ["lic", "ado", "apprentice development officer", "insurance"],
  }),
  // ---------------------------------------------------------------- UPSC & Defence
  exam({
    slug: "upsc-cse-prelims", name: "UPSC Civil Services Prelims (GS-I + CSAT)", nameHi: "यूपीएससी सिविल सेवा प्रारंभिक (GS-I + CSAT)", short: "UPSC CSE", category: "upsc",
    body: "Union Public Service Commission", stage: "Preliminary Examination", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://upsc.gov.in", level: "Graduate", patternBasis: "official", popular: true,
    sections: [upscGs, upscCsat],
    papers: [
      { id: "gs1", name: "Paper I · General Studies", nameHi: "प्रश्नपत्र I · सामान्य अध्ययन", timeMin: 120, sectionIds: ["gs1"] },
      { id: "csat", name: "Paper II · CSAT", nameHi: "प्रश्नपत्र II · सीसैट", timeMin: 120, sectionIds: ["csat"] },
    ],
    patternNote: "Merit is decided by GS-I only; CSAT must be cleared with 33%. Negative marking is 1/3 of the marks of the question.",
    patternNoteHi: "मेरिट केवल GS-I से बनती है; CSAT में 33% लाना अनिवार्य है। गलत उत्तर पर प्रश्न के अंकों का 1/3 कटता है।",
    keywords: ["upsc", "ias", "ips", "civil services", "prelims", "csat"],
  }),
  exam({
    slug: "cds", name: "UPSC CDS (IMA/INA/AFA)", nameHi: "यूपीएससी सीडीएस", short: "CDS", category: "defence",
    body: "Union Public Service Commission", stage: "Written Examination", stageHi: "लिखित परीक्षा",
    officialSite: "https://upsc.gov.in", level: "Graduate", patternBasis: "official",
    sections: [cdsEnglish, cdsGk, cdsMaths],
    papers: [
      { id: "english", name: "English (2 h)", nameHi: "अंग्रेज़ी (2 घंटे)", timeMin: 120, sectionIds: ["english"] },
      { id: "gk", name: "General Knowledge (2 h)", nameHi: "सामान्य ज्ञान (2 घंटे)", timeMin: 120, sectionIds: ["gk"] },
      { id: "maths", name: "Elementary Mathematics (2 h)", nameHi: "प्रारंभिक गणित (2 घंटे)", timeMin: 120, sectionIds: ["maths"] },
    ],
    patternNote: "Each paper is 100 marks; OTA candidates take only English and GK.",
    patternNoteHi: "हर प्रश्नपत्र 100 अंक का है; OTA अभ्यर्थी केवल अंग्रेज़ी व सामान्य ज्ञान देते हैं।",
    keywords: ["cds", "combined defence services", "ima", "ota"],
  }),
  exam({
    slug: "nda", name: "UPSC NDA & NA", nameHi: "यूपीएससी एनडीए व एनए", short: "NDA", category: "defence",
    body: "Union Public Service Commission", stage: "Written Examination", stageHi: "लिखित परीक्षा",
    officialSite: "https://upsc.gov.in", level: "12th", patternBasis: "official", popular: true,
    sections: [ndaMaths, ndaEnglish, ndaGk],
    papers: [
      { id: "maths", name: "Mathematics (2.5 h, 300 marks)", nameHi: "गणित (2.5 घंटे, 300 अंक)", timeMin: 150, sectionIds: ["maths"] },
      { id: "gat", name: "General Ability Test (2.5 h, 600 marks)", nameHi: "सामान्य योग्यता परीक्षा (2.5 घंटे, 600 अंक)", timeMin: 150, sectionIds: ["gat-english", "gat-gk"] },
    ],
    keywords: ["nda", "national defence academy", "naval academy"],
  }),
  exam({
    slug: "afcat", name: "AFCAT (Air Force Common Admission Test)", nameHi: "एएफ़कैट", short: "AFCAT", category: "defence",
    body: "Indian Air Force", stage: "Online Test", stageHi: "ऑनलाइन परीक्षा",
    officialSite: "https://afcat.edcil.co.in", durationMin: 120, level: "Graduate", patternBasis: "indicative",
    sections: [
      sec("ga", "General Awareness", "सामान्य जागरूकता", 25, 3, 1, [...GA_MIX, ...w("ga", "defence:4")]),
      sec("english", "Verbal Ability in English", "अंग्रेज़ी शाब्दिक योग्यता", 30, 3, 1, SSC_ENGLISH),
      sec("quant", "Numerical Ability", "संख्यात्मक योग्यता", 20, 3, 1, BASIC_QUANT),
      sec("reasoning", "Reasoning & Military Aptitude", "तर्कशक्ति व सैन्य अभिरुचि", 25, 3, 1, AFCAT_REASONING),
    ],
    patternNote: "100 questions, 300 marks, +3/−1, 2 hours. The IAF does not publish section counts; the split shown is indicative from recent papers.",
    patternNoteHi: "100 प्रश्न, 300 अंक, +3/−1, 2 घंटे। वायुसेना सेक्शनवार संख्या प्रकाशित नहीं करती; दिखाया गया विभाजन हाल के पेपरों पर आधारित सांकेतिक है।",
    keywords: ["afcat", "air force", "iaf", "flying branch"],
  }),
  exam({
    slug: "agniveer-army-gd", name: "Agniveer Army GD (CEE)", nameHi: "अग्निवीर आर्मी जीडी (CEE)", short: "Agniveer", category: "defence",
    body: "Indian Army", stage: "Common Entrance Exam (online)", stageHi: "सामान्य प्रवेश परीक्षा (ऑनलाइन)",
    officialSite: "https://joinindianarmy.nic.in", durationMin: 60, level: "10th", patternBasis: "official", popular: true,
    sections: [
      sec("ga", "General Knowledge", "सामान्य ज्ञान", 15, 2, 0.5, [...GA_MIX, ...w("ga", "defence:3")]),
      sec("science", "General Science", "सामान्य विज्ञान", 15, 2, 0.5, SCIENCE_10),
      sec("quant", "Mathematics", "गणित", 15, 2, 0.5, BASIC_QUANT),
      sec("reasoning", "Logical Reasoning", "तार्किक क्षमता", 5, 2, 0.5, BASIC_REASONING),
    ],
    keywords: ["agniveer", "agnipath", "army gd", "army"],
  }),
  // ---------------------------------------------------------------- Uttar Pradesh
  exam({
    slug: "up-police-constable", name: "UP Police Constable", nameHi: "यूपी पुलिस कांस्टेबल", short: "UP Police", category: "up",
    body: "UP Police Recruitment & Promotion Board", stage: "Written Examination", stageHi: "लिखित परीक्षा",
    officialSite: "https://uppbpb.gov.in", durationMin: 120, level: "12th", patternBasis: "official", popular: true,
    sections: [
      sec("ga", "General Knowledge", "सामान्य ज्ञान", 38, 2, 0.5, UP_GK),
      sec("hindi", "General Hindi", "सामान्य हिंदी", 37, 2, 0.5, HINDI_GENERAL),
      sec("quant", "Numerical & Mental Ability", "संख्यात्मक व मानसिक योग्यता", 38, 2, 0.5, BASIC_QUANT),
      sec("reasoning", "Mental Aptitude, IQ & Reasoning", "मानसिक अभिरुचि, बुद्धिलब्धि व तर्कशक्ति", 37, 2, 0.5, BASIC_REASONING),
    ],
    keywords: ["up police", "constable", "uppbpb", "sipahi"],
  }),
  exam({
    slug: "upsssc-pet", name: "UPSSSC PET", nameHi: "यूपीएसएसएससी पीईटी", short: "PET", category: "up",
    body: "UP Subordinate Services Selection Commission", stage: "Preliminary Eligibility Test (OMR)", stageHi: "प्रारंभिक अर्हता परीक्षा (OMR)",
    officialSite: "https://upsssc.gov.in", durationMin: 120, level: "10th", patternBasis: "official", popular: true,
    sections: [
      sec("history", "Indian History", "भारतीय इतिहास", 5, 1, 0.25, w("history", "ancient:2 medieval:2 modern:1")),
      sec("movement", "Indian National Movement", "भारतीय राष्ट्रीय आंदोलन", 5, 1, 0.25, w("history", "freedom-struggle:1")),
      sec("geography", "Geography", "भूगोल", 5, 1, 0.25, w("geography", "indian:2 physical:1 world:1")),
      sec("economy", "Indian Economy", "भारतीय अर्थव्यवस्था", 5, 1, 0.25, w("economy", "basics:2 banking:1 budget:1 planning:1")),
      sec("polity", "Indian Constitution & Public Administration", "भारतीय संविधान व लोक प्रशासन", 5, 1, 0.25, w("polity", "constitution:2 fundamental-rights:1 parliament:1 public-admin:1")),
      sec("science", "General Science", "सामान्य विज्ञान", 5, 1, 0.25, SCIENCE_10),
      sec("arithmetic", "Elementary Arithmetic", "प्रारंभिक अंकगणित", 5, 1, 0.25, BASIC_QUANT),
      sec("hindi", "General Hindi", "सामान्य हिंदी", 5, 1, 0.25, HINDI_GENERAL),
      sec("english", "General English", "सामान्य अंग्रेज़ी", 5, 1, 0.25, w("english", "grammar:2 synonyms:1 antonyms:1 fill-blanks:1")),
      sec("reasoning", "Logic & Reasoning", "तर्क व तर्कशक्ति", 5, 1, 0.25, BASIC_REASONING),
      sec("current", "Current Affairs", "समसामयिकी", 10, 1, 0.25, w("ga", "current-affairs:5 schemes:1 sports:1 awards:1 state-gk:2")),
      sec("awareness", "General Awareness", "सामान्य जागरूकता", 10, 1, 0.25, w("ga", "static-gk:4 important-days:1 books-authors:1 art-culture:1 organisations:1 state-gk:2")),
      sec("passage", "Unseen Hindi Passages (2)", "हिंदी अपठित गद्यांश (2)", 10, 1, 0.25, w("hindi", "gadyansh:1")),
      sec("graph", "Graph Interpretation (2 graphs)", "ग्राफ विश्लेषण (2 ग्राफ)", 10, 1, 0.25, w("data", "graph:1")),
      sec("table", "Table Interpretation (2 tables)", "तालिका विश्लेषण (2 तालिकाएँ)", 10, 1, 0.25, w("data", "table:1")),
    ],
    keywords: ["pet", "upsssc", "preliminary eligibility test", "up"],
  }),
  exam({
    slug: "uppsc-prelims", name: "UPPSC (PCS) Prelims", nameHi: "यूपीपीएससी (पीसीएस) प्रारंभिक", short: "UPPSC", category: "up",
    body: "Uttar Pradesh Public Service Commission", stage: "Preliminary Examination", stageHi: "प्रारंभिक परीक्षा",
    officialSite: "https://uppsc.up.nic.in", level: "Graduate", patternBasis: "official",
    sections: [
      sec("gs1", "General Studies I", "सामान्य अध्ययन I", 150, round2(200 / 150), round2(200 / 150 / 3), [...UPSC_GS, ...w("ga", "state-gk:8")]),
      sec("csat", "General Studies II (CSAT, qualifying 33%)", "सामान्य अध्ययन II (सीसैट, क्वालिफ़ाइंग 33%)", 100, 2, round2(2 / 3), [...CSAT, ...w("hindi", "gadyansh:4 vakya-shuddhi:2 paryayvachi:1 vilom:1"), ...w("english", "grammar:3")], { qualifying: true }),
    ],
    papers: [
      { id: "gs1", name: "Paper I · GS (2 h, 200 marks)", nameHi: "प्रश्नपत्र I · सामान्य अध्ययन (2 घंटे)", timeMin: 120, sectionIds: ["gs1"] },
      { id: "csat", name: "Paper II · CSAT (2 h, 200 marks)", nameHi: "प्रश्नपत्र II · सीसैट (2 घंटे)", timeMin: 120, sectionIds: ["csat"] },
    ],
    tipsEn: ["UP-specific GK (history, geography, economy of UP) is a large part of GS-I — prepare it separately."],
    tipsHi: ["GS-I में यूपी विशेष GK (यूपी का इतिहास, भूगोल, अर्थव्यवस्था) बड़ा हिस्सा है — इसे अलग से तैयार करें।"],
    keywords: ["uppsc", "pcs", "ro aro", "up state"],
  }),
  // ---------------------------------------------------------------- Teaching
  exam({
    slug: "ctet-paper-1", name: "CTET Paper 1 (Classes 1–5)", nameHi: "सीटेट पेपर 1 (कक्षा 1–5)", short: "CTET P1", category: "teaching",
    body: "Central Board of Secondary Education", stage: "Paper 1", stageHi: "पेपर 1",
    officialSite: "https://ctet.nic.in", durationMin: 150, level: "D.El.Ed/B.Ed", patternBasis: "official", popular: true,
    sections: ctet1, keywords: ["ctet", "primary teacher", "prt", "tet"],
  }),
  exam({
    slug: "ctet-paper-2", name: "CTET Paper 2 (Classes 6–8)", nameHi: "सीटेट पेपर 2 (कक्षा 6–8)", short: "CTET P2", category: "teaching",
    body: "Central Board of Secondary Education", stage: "Paper 2", stageHi: "पेपर 2",
    officialSite: "https://ctet.nic.in", durationMin: 150, level: "D.El.Ed/B.Ed", patternBasis: "official",
    sections: ctet2, keywords: ["ctet", "tgt", "upper primary", "tet"],
  }),
  exam({
    slug: "uptet-paper-1", name: "UPTET Paper 1 (Primary)", nameHi: "यूपीटेट पेपर 1 (प्राथमिक)", short: "UPTET", category: "teaching",
    body: "UP Education Service Selection Commission", stage: "Paper 1", stageHi: "पेपर 1",
    officialSite: "https://upessc.up.gov.in", durationMin: 150, level: "D.El.Ed/B.Ed", patternBasis: "official",
    sections: ctet1.map((s) => (s.id === "lang2" ? { ...s, name: "Language II (English/Urdu/Sanskrit)", nameHi: "भाषा II (अंग्रेज़ी/उर्दू/संस्कृत)" } : s)),
    keywords: ["uptet", "up tet", "primary teacher"],
  }),
  exam({
    slug: "super-tet", name: "UP Super TET (Assistant Teacher, Classes 1–5)", nameHi: "यूपी सुपर टेट (सहायक अध्यापक)", short: "Super TET", category: "teaching",
    body: "UP Education Service Selection Commission", stage: "Written Examination (OMR)", stageHi: "लिखित परीक्षा (OMR)",
    officialSite: "https://upessc.up.gov.in", durationMin: 120, level: "D.El.Ed/B.Ed", patternBasis: "official",
    sections: [
      sec("gk", "General Knowledge & Current Affairs", "सामान्य ज्ञान व करंट अफेयर्स", 25, 3, 1, UP_GK),
      sec("reasoning", "Reasoning Ability", "तार्किक क्षमता", 5, 3, 1, BASIC_REASONING),
      sec("language", "Hindi, Sanskrit & English", "हिंदी, संस्कृत व अंग्रेज़ी", 30, 3, 1, [...w("hindi", "sandhi:2 samas:2 paryayvachi:1 vilom:1 muhavare:1 alankar:1 sahitya:2"), ...w("sanskrit", "vyakaran:3 shabd:2"), ...w("english", "grammar:3 synonyms:1 antonyms:1")]),
      sec("science", "Science", "विज्ञान", 8, 3, 1, SCIENCE_10),
      sec("maths", "Mathematics", "गणित", 16, 3, 1, BASIC_QUANT),
      sec("evs", "Environment & Social Studies", "पर्यावरण व सामाजिक अध्ययन", 8, 3, 1, [...w("evs", "family:1 food-water:1 plants-animals:1"), ...w("history", "freedom-struggle:1"), ...w("polity", "constitution:1"), ...w("geography", "indian:1 environment:1")]),
      sec("teaching", "Teaching Skills", "शिक्षण कौशल", 8, 3, 1, w("cdp", "assessment:3 learning-theories:2")),
      sec("cdp", "Child Psychology", "बाल मनोविज्ञान", 8, 3, 1, CDP),
      sec("it", "Information Technology", "सूचना प्रौद्योगिकी", 4, 3, 1, w("computer", "fundamentals:2 ms-office:1 internet:1")),
      sec("lifeskills", "Life Skills, Management & Attitude", "जीवन कौशल, प्रबंधन व अभिवृत्ति", 8, 3, 1, w("lifeskills", "life-skills:1 management:1")),
    ],
    patternNote: "Revised 2026 scheme (UPESSC Advt. 05/2026): 120 questions, 360 marks, +3/−1, 2 hours. Older 150-question papers used no negative marking.",
    patternNoteHi: "संशोधित 2026 योजना (UPESSC विज्ञापन 05/2026): 120 प्रश्न, 360 अंक, +3/−1, 2 घंटे। पुराने 150 प्रश्नों वाले पेपर में नेगेटिव मार्किंग नहीं थी।",
    tipsEn: ["The 2026 scheme has negative marking (−1 per wrong) — the old 'attempt everything' TET habit will cost marks here."],
    tipsHi: ["2026 योजना में नेगेटिव मार्किंग (गलत पर −1) है — 'सब प्रश्न करो' वाली TET आदत यहाँ नुकसान करेगी।"],
    keywords: ["super tet", "supertet", "assistant teacher", "up primary"],
  }),
  // ---------------------------------------------------------------- Police (generic)
  exam({
    slug: "state-police-si", name: "State Police SI / Constable (Generic Pattern)", nameHi: "राज्य पुलिस एसआई / कांस्टेबल (सामान्य पैटर्न)", short: "Police SI", category: "police",
    body: "State Police Recruitment Boards", stage: "Written Examination", stageHi: "लिखित परीक्षा",
    officialSite: "https://www.mha.gov.in", durationMin: 120, level: "Graduate", patternBasis: "indicative",
    sections: [
      sec("ga", "General Knowledge & Current Affairs", "सामान्य ज्ञान व करंट अफेयर्स", 50, 1, 0.25, UP_GK),
      sec("hindi", "General Hindi", "सामान्य हिंदी", 50, 1, 0.25, HINDI_GENERAL),
      sec("quant", "Numerical Ability", "संख्यात्मक योग्यता", 50, 1, 0.25, BASIC_QUANT),
      sec("reasoning", "Mental Ability & Reasoning", "मानसिक योग्यता व तर्कशक्ति", 50, 1, 0.25, SSC_REASONING),
    ],
    patternNote: "Generic practice pattern for Hindi-belt state police exams (UP SI, Bihar, MP, Rajasthan, Haryana…). Every state differs — check your state board's notification.",
    patternNoteHi: "हिंदी भाषी राज्यों की पुलिस परीक्षाओं (यूपी एसआई, बिहार, एमपी, राजस्थान, हरियाणा…) के लिए सामान्य अभ्यास पैटर्न। हर राज्य का पैटर्न अलग है — अपने राज्य बोर्ड की अधिसूचना देखें।",
    keywords: ["police", "si", "daroga", "sub inspector", "bihar police", "mp police", "rajasthan police"],
  }),
];

export const EXAM_SLUGS = EXAMS.map((e) => e.slug);
