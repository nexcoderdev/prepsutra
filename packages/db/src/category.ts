import type { Category } from "./constants";

/** Priority order matters: first match wins. */
const RULES: Array<[Category, RegExp]> = [
  ["Mock Tests", /\bmock\b|test\s*series|online\s+tests?|practice\s+tests?|free\s+tests?\b|मॉक|टेस्ट\s*सीरीज|ऑनलाइन\s*टेस्ट|प्रैक्टिस\s*टेस्ट/i],
  ["Hindi Grammar", /grammar|vyakaran|व्याकरण|\bsandhi\b|\bsamas\b|संधि|समास|मुहावर|लोकोक्ति|पर्यायवाची|विलोम/i],
  ["Current Affairs", /current\s+affairs|करंट\s*अफेयर्स|समसामयिकी|सामयिकी|daily\s+gk|\bnews\b|समाचार/i],
  ["Previous Year Papers", /previous\s+year|\bpyqs?\b|question\s+papers?|solved\s+papers?|पिछले\s*वर्ष|प्रश्न\s*पत्र|पुराने\s*पेपर|सॉल्व्ड\s*पेपर/i],
  ["Typing", /typing|टाइपिंग|krutidev|kruti\s+dev|mangal\s+font|keyboard/i],
  ["Study Material", /study\s+material|\bnotes\b|\bpdfs?\b|e-?books?|syllabus|अध्ययन\s*सामग्री|नोट्स|पाठ्यक्रम|सिलेबस/i],
  ["YouTube", /youtube|video\s+lectures?|वीडियो|यूट्यूब/i],
  ["Blogs", /\bblogs?\b|ब्लॉग|\barticles?\b|लेख/i],
];

export function guessCategory(title: string, description?: string | null): Category {
  const text = `${title || ""} ${description || ""}`;
  for (const [cat, re] of RULES) if (re.test(text)) return cat;
  return "Others";
}

/** Devanagari present -> HINDI, otherwise BOTH (English page about Hindi prep). */
export function detectLang(text: string): "HINDI" | "BOTH" {
  return /[\u0900-\u097F]/.test(text || "") ? "HINDI" : "BOTH";
}
