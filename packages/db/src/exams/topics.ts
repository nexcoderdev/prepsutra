/**
 * Canonical subject + topic catalogue shared by every exam.
 * Questions are stored with (subject, topic) keys from here, so one bank serves many exams
 * (an SSC CGL percentage question is also valid practice for CHSL, MTS, RRB …).
 */

export const SUBJECTS = {
  quant: { en: "Quantitative Aptitude", hi: "गणित / संख्यात्मक अभियोग्यता" },
  reasoning: { en: "Reasoning", hi: "तर्कशक्ति (रीजनिंग)" },
  english: { en: "English Language", hi: "अंग्रेज़ी भाषा" },
  hindi: { en: "General Hindi", hi: "सामान्य हिंदी" },
  ga: { en: "General Awareness & Current Affairs", hi: "सामान्य जागरूकता व करंट अफेयर्स" },
  history: { en: "History", hi: "इतिहास" },
  polity: { en: "Indian Polity", hi: "भारतीय राजव्यवस्था" },
  geography: { en: "Geography & Environment", hi: "भूगोल व पर्यावरण" },
  economy: { en: "Indian Economy", hi: "भारतीय अर्थव्यवस्था" },
  science: { en: "General Science", hi: "सामान्य विज्ञान" },
  computer: { en: "Computer Knowledge", hi: "कंप्यूटर ज्ञान" },
  cdp: { en: "Child Development & Pedagogy", hi: "बाल विकास व शिक्षाशास्त्र" },
  evs: { en: "Environmental Studies", hi: "पर्यावरण अध्ययन" },
  maths: { en: "Mathematics (Higher)", hi: "गणित (उच्च स्तर)" },
  sanskrit: { en: "Sanskrit", hi: "संस्कृत" },
  lifeskills: { en: "Life Skills & Management", hi: "जीवन कौशल व प्रबंधन" },
  data: { en: "Graph & Table Interpretation", hi: "ग्राफ व तालिका विश्लेषण" },
} as const;

export type SubjectKey = keyof typeof SUBJECTS;
export const SUBJECT_KEYS = Object.keys(SUBJECTS) as SubjectKey[];

export interface TopicInfo {
  en: string;
  hi: string;
}

export const TOPICS: Record<SubjectKey, Record<string, TopicInfo>> = {
  quant: {
    "number-system": { en: "Number System", hi: "संख्या पद्धति" },
    simplification: { en: "Simplification / BODMAS", hi: "सरलीकरण" },
    "hcf-lcm": { en: "HCF & LCM", hi: "म.स. और ल.स." },
    percentage: { en: "Percentage", hi: "प्रतिशत" },
    "profit-loss": { en: "Profit, Loss & Discount", hi: "लाभ, हानि व छूट" },
    "si-ci": { en: "Simple & Compound Interest", hi: "साधारण व चक्रवृद्धि ब्याज" },
    "ratio-proportion": { en: "Ratio & Proportion", hi: "अनुपात व समानुपात" },
    partnership: { en: "Partnership", hi: "साझेदारी" },
    average: { en: "Average", hi: "औसत" },
    "mixture-alligation": { en: "Mixture & Alligation", hi: "मिश्रण व एलीगेशन" },
    "time-work": { en: "Time & Work, Pipes & Cisterns", hi: "समय व कार्य, नल व टंकी" },
    "speed-distance": { en: "Time, Speed & Distance, Trains, Boats", hi: "चाल, समय व दूरी, रेल, नाव" },
    ages: { en: "Problems on Ages", hi: "आयु संबंधी प्रश्न" },
    algebra: { en: "Algebra", hi: "बीजगणित" },
    geometry: { en: "Geometry", hi: "ज्यामिति" },
    mensuration: { en: "Mensuration", hi: "क्षेत्रमिति" },
    trigonometry: { en: "Trigonometry & Heights", hi: "त्रिकोणमिति व ऊँचाई-दूरी" },
    statistics: { en: "Statistics (Mean, Median, Mode)", hi: "सांख्यिकी" },
    "data-interpretation": { en: "Data Interpretation", hi: "आँकड़ों का विश्लेषण (DI)" },
    quadratic: { en: "Quadratic Equations", hi: "द्विघात समीकरण" },
    approximation: { en: "Approximation", hi: "सन्निकटन" },
    "number-series": { en: "Number Series (Missing / Wrong)", hi: "संख्या श्रृंखला" },
    probability: { en: "Probability, Permutation & Combination", hi: "प्रायिकता, क्रमचय-संचय" },
  },
  reasoning: {
    analogy: { en: "Analogy", hi: "सादृश्यता" },
    classification: { en: "Classification (Odd one out)", hi: "वर्गीकरण (विषम चुनें)" },
    "number-series": { en: "Number Series", hi: "संख्या श्रृंखला" },
    "letter-series": { en: "Letter / Alphanumeric Series", hi: "अक्षर श्रृंखला" },
    "coding-decoding": { en: "Coding-Decoding", hi: "कोडिंग-डिकोडिंग" },
    "blood-relation": { en: "Blood Relations", hi: "रक्त संबंध" },
    direction: { en: "Direction & Distance", hi: "दिशा व दूरी" },
    "order-ranking": { en: "Order & Ranking", hi: "क्रम व रैंकिंग" },
    syllogism: { en: "Syllogism", hi: "न्याय निगमन (सिलोजिज़्म)" },
    "seating-arrangement": { en: "Seating Arrangement", hi: "बैठक व्यवस्था" },
    puzzle: { en: "Puzzles", hi: "पहेली" },
    inequality: { en: "Inequality", hi: "असमानता" },
    "venn-diagram": { en: "Venn Diagram", hi: "वेन आरेख" },
    "mirror-water": { en: "Mirror & Water Image", hi: "दर्पण व जल प्रतिबिंब" },
    "paper-folding": { en: "Paper Folding & Cutting", hi: "कागज़ मोड़ना व काटना" },
    "embedded-figure": { en: "Embedded / Completion of Figures", hi: "निहित आकृति" },
    "counting-figures": { en: "Counting of Figures", hi: "आकृतियों की गिनती" },
    "figure-series": { en: "Figure Series / Pattern Completion", hi: "आकृति श्रृंखला / पैटर्न पूर्ति" },
    "figure-classification": { en: "Non-verbal Odd One Out", hi: "आकृति वर्गीकरण (विषम आकृति)" },
    "missing-number": { en: "Missing Number", hi: "लुप्त संख्या" },
    "statement-conclusion": { en: "Statement & Conclusion / Assumption", hi: "कथन व निष्कर्ष" },
    "calendar-clock": { en: "Calendar & Clock", hi: "कैलेंडर व घड़ी" },
    "dictionary-order": { en: "Dictionary Order / Word Arrangement", hi: "शब्दकोश क्रम" },
    "data-sufficiency": { en: "Data Sufficiency & Decision Making", hi: "पर्याप्तता व निर्णय" },
    "military-aptitude": { en: "Military Aptitude / Spatial Ability", hi: "सैन्य अभिरुचि" },
  },
  english: {
    "error-spotting": { en: "Error Spotting", hi: "त्रुटि पहचान" },
    "fill-blanks": { en: "Fill in the Blanks", hi: "रिक्त स्थान" },
    synonyms: { en: "Synonyms", hi: "समानार्थी शब्द" },
    antonyms: { en: "Antonyms", hi: "विलोम शब्द" },
    idioms: { en: "Idioms & Phrases", hi: "मुहावरे व वाक्यांश" },
    "one-word": { en: "One Word Substitution", hi: "एक शब्द" },
    spelling: { en: "Spelling Correction", hi: "वर्तनी" },
    "cloze-test": { en: "Cloze Test", hi: "क्लोज़ टेस्ट" },
    "reading-comprehension": { en: "Reading Comprehension", hi: "अपठित गद्यांश" },
    "para-jumbles": { en: "Para Jumbles / Sentence Rearrangement", hi: "वाक्य पुनर्व्यवस्था" },
    "sentence-improvement": { en: "Sentence Improvement", hi: "वाक्य सुधार" },
    voice: { en: "Active & Passive Voice", hi: "वाच्य" },
    narration: { en: "Direct & Indirect Speech", hi: "कथन" },
    grammar: { en: "Grammar (Tense, Articles, Prepositions)", hi: "व्याकरण" },
    "english-pedagogy": { en: "English Language Pedagogy", hi: "अंग्रेज़ी शिक्षाशास्त्र" },
  },
  hindi: {
    sandhi: { en: "Sandhi", hi: "संधि" },
    samas: { en: "Samas", hi: "समास" },
    "upsarg-pratyay": { en: "Upsarg & Pratyay", hi: "उपसर्ग व प्रत्यय" },
    paryayvachi: { en: "Synonyms (Paryayvachi)", hi: "पर्यायवाची" },
    vilom: { en: "Antonyms (Vilom)", hi: "विलोम" },
    "tatsam-tadbhav": { en: "Tatsam-Tadbhav", hi: "तत्सम-तद्भव" },
    muhavare: { en: "Idioms (Muhavare)", hi: "मुहावरे" },
    lokokti: { en: "Proverbs (Lokokti)", hi: "लोकोक्तियाँ" },
    "ling-vachan": { en: "Gender & Number", hi: "लिंग व वचन" },
    karak: { en: "Karak & Vibhakti", hi: "कारक" },
    "vakya-shuddhi": { en: "Sentence Correction", hi: "वाक्य शुद्धि" },
    vartani: { en: "Spelling (Vartani)", hi: "वर्तनी" },
    "vakyansh-ek-shabd": { en: "One Word Substitution", hi: "वाक्यांश के लिए एक शब्द" },
    anekarthi: { en: "Words with Multiple Meanings", hi: "अनेकार्थी शब्द" },
    alankar: { en: "Alankar", hi: "अलंकार" },
    ras: { en: "Ras & Chhand", hi: "रस व छंद" },
    sahitya: { en: "Hindi Literature (Writers & Works)", hi: "हिंदी साहित्य (लेखक व रचनाएँ)" },
    gadyansh: { en: "Unseen Passage", hi: "अपठित गद्यांश" },
    "hindi-pedagogy": { en: "Hindi Language Pedagogy", hi: "हिंदी शिक्षाशास्त्र" },
  },
  ga: {
    "current-affairs": { en: "Current Affairs", hi: "समसामयिकी" },
    "static-gk": { en: "Static GK", hi: "स्थैतिक सामान्य ज्ञान" },
    sports: { en: "Sports", hi: "खेल" },
    awards: { en: "Awards & Honours", hi: "पुरस्कार व सम्मान" },
    "books-authors": { en: "Books & Authors", hi: "पुस्तकें व लेखक" },
    "important-days": { en: "Important Days", hi: "महत्वपूर्ण दिवस" },
    "art-culture": { en: "Art & Culture", hi: "कला व संस्कृति" },
    schemes: { en: "Government Schemes", hi: "सरकारी योजनाएँ" },
    organisations: { en: "National & International Organisations", hi: "राष्ट्रीय व अंतरराष्ट्रीय संगठन" },
    defence: { en: "Defence & Security", hi: "रक्षा व सुरक्षा" },
    "state-gk": { en: "State GK (Uttar Pradesh)", hi: "राज्य सामान्य ज्ञान (उत्तर प्रदेश)" },
    "banking-awareness": { en: "Banking & Financial Awareness", hi: "बैंकिंग व वित्तीय जागरूकता" },
  },
  history: {
    ancient: { en: "Ancient India", hi: "प्राचीन भारत" },
    medieval: { en: "Medieval India", hi: "मध्यकालीन भारत" },
    modern: { en: "Modern India", hi: "आधुनिक भारत" },
    "freedom-struggle": { en: "Indian National Movement", hi: "भारतीय राष्ट्रीय आंदोलन" },
    world: { en: "World History", hi: "विश्व इतिहास" },
  },
  polity: {
    constitution: { en: "Constitution: Making, Preamble, Features", hi: "संविधान: निर्माण, प्रस्तावना, विशेषताएँ" },
    "fundamental-rights": { en: "Fundamental Rights, DPSP & Duties", hi: "मौलिक अधिकार, नीति निदेशक तत्व व कर्तव्य" },
    parliament: { en: "Parliament & State Legislature", hi: "संसद व विधानमंडल" },
    executive: { en: "President, PM, Governor, CM", hi: "कार्यपालिका" },
    judiciary: { en: "Judiciary", hi: "न्यायपालिका" },
    "local-govt": { en: "Panchayati Raj & Local Bodies", hi: "पंचायती राज व स्थानीय निकाय" },
    "public-admin": { en: "Public Administration & Governance", hi: "लोक प्रशासन व शासन" },
  },
  geography: {
    physical: { en: "Physical Geography", hi: "भौतिक भूगोल" },
    indian: { en: "Indian Geography", hi: "भारत का भूगोल" },
    world: { en: "World Geography", hi: "विश्व भूगोल" },
    environment: { en: "Environment & Ecology", hi: "पर्यावरण व पारिस्थितिकी" },
  },
  economy: {
    basics: { en: "Basic Economics & National Income", hi: "अर्थशास्त्र की मूल बातें व राष्ट्रीय आय" },
    banking: { en: "Money, Banking & RBI", hi: "मुद्रा, बैंकिंग व RBI" },
    budget: { en: "Budget, Taxation & Fiscal Policy", hi: "बजट, कराधान व राजकोषीय नीति" },
    planning: { en: "Planning, Schemes & Development", hi: "योजना व विकास" },
  },
  science: {
    physics: { en: "Physics", hi: "भौतिकी" },
    chemistry: { en: "Chemistry", hi: "रसायन विज्ञान" },
    biology: { en: "Biology", hi: "जीव विज्ञान" },
    "sci-tech": { en: "Science & Technology", hi: "विज्ञान व प्रौद्योगिकी" },
    "science-pedagogy": { en: "Science Pedagogy", hi: "विज्ञान शिक्षाशास्त्र" },
  },
  computer: {
    fundamentals: { en: "Computer Fundamentals", hi: "कंप्यूटर की मूल बातें" },
    "ms-office": { en: "MS Office & Software", hi: "MS Office व सॉफ़्टवेयर" },
    internet: { en: "Internet, Networking & Security", hi: "इंटरनेट, नेटवर्क व सुरक्षा" },
  },
  cdp: {
    development: { en: "Child Development Principles", hi: "बाल विकास के सिद्धांत" },
    "learning-theories": { en: "Learning Theories (Piaget, Vygotsky, Kohlberg)", hi: "अधिगम सिद्धांत (पियाजे, वायगोत्स्की, कोहलबर्ग)" },
    inclusive: { en: "Inclusive Education & Special Needs", hi: "समावेशी शिक्षा" },
    intelligence: { en: "Intelligence, Motivation & Individual Differences", hi: "बुद्धि, अभिप्रेरणा व वैयक्तिक भिन्नता" },
    assessment: { en: "Assessment (CCE) & Teaching Methods", hi: "मूल्यांकन (CCE) व शिक्षण विधियाँ" },
  },
  evs: {
    family: { en: "Family, Friends & Shelter", hi: "परिवार, मित्र व आवास" },
    "food-water": { en: "Food, Water & Health", hi: "भोजन, पानी व स्वास्थ्य" },
    "plants-animals": { en: "Plants & Animals", hi: "पौधे व जंतु" },
    "evs-pedagogy": { en: "EVS Pedagogy", hi: "पर्यावरण शिक्षाशास्त्र" },
  },
  maths: {
    algebra: { en: "Algebra (Sets, Complex Numbers, Sequences)", hi: "बीजगणित" },
    matrices: { en: "Matrices & Determinants", hi: "आव्यूह व सारणिक" },
    trigonometry: { en: "Trigonometry", hi: "त्रिकोणमिति" },
    "coordinate-geometry": { en: "Analytical Geometry (2D & 3D)", hi: "निर्देशांक ज्यामिति" },
    calculus: { en: "Differential & Integral Calculus", hi: "अवकल व समाकल गणित" },
    vectors: { en: "Vector Algebra", hi: "सदिश बीजगणित" },
    "statistics-probability": { en: "Statistics & Probability", hi: "सांख्यिकी व प्रायिकता" },
    "maths-pedagogy": { en: "Mathematics Pedagogy", hi: "गणित शिक्षाशास्त्र" },
  },
  sanskrit: {
    vyakaran: { en: "Sanskrit Grammar", hi: "संस्कृत व्याकरण" },
    shabd: { en: "Sanskrit Vocabulary & Translation", hi: "संस्कृत शब्दावली व अनुवाद" },
  },
  lifeskills: {
    "life-skills": { en: "Life Skills", hi: "जीवन कौशल" },
    management: { en: "Management & Aptitude", hi: "प्रबंधन व अभिवृत्ति" },
  },
  data: {
    graph: { en: "Graph Interpretation", hi: "ग्राफ विश्लेषण" },
    table: { en: "Table Interpretation", hi: "तालिका विश्लेषण" },
  },
};

export function topicLabel(subject: string, topic: string): TopicInfo {
  const s = (TOPICS as Record<string, Record<string, TopicInfo>>)[subject];
  return s?.[topic] ?? { en: topic.replace(/-/g, " "), hi: topic.replace(/-/g, " ") };
}

export function subjectLabel(subject: string): TopicInfo {
  return (SUBJECTS as Record<string, TopicInfo>)[subject] ?? { en: subject, hi: subject };
}

export function isKnownTopic(subject: string, topic: string): boolean {
  const s = (TOPICS as Record<string, Record<string, TopicInfo>>)[subject];
  return Boolean(s && s[topic]);
}
