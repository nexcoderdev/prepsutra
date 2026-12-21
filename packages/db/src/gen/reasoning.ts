/**
 * Procedural verbal/analytical reasoning generators. Every answer is computed (shift ciphers are re-applied,
 * directions are walked step by step, ranks are added, calendar days come from real dates, clock angles from the formula).
 */
import type { Diff } from "../mock/assemble";
import { LETTERS, byDiff, mcq, nearNumbers, pick, ri, shuffled, type GenQuestion, type Rand } from "./core";

const R = (topic: string) => ({ subject: "reasoning", topic });
const L = (i: number) => LETTERS[((i % 26) + 26) % 26]!;
const pos = (c: string) => LETTERS.indexOf(c.toUpperCase());

// ------------------------------------------------------------------ letter series
export function genLetterSeries(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["skip"], ["skip", "pair", "inc"], ["pair", "inc", "triple"]] as const) as readonly string[]);
  let terms: string[] = [];
  let en = "";
  let hi = "";
  if (kind === "skip") {
    const s = ri(r, 0, 10);
    const k = ri(r, 2, 5);
    terms = [0, 1, 2, 3, 4, 5].map((i) => L(s + k * i));
    en = `Each letter moves ${k} places forward: ${terms.map((t) => `${t}(${pos(t) + 1})`).join(", ")}.`;
    hi = `हर अक्षर ${k} स्थान आगे बढ़ता है: ${terms.map((t) => `${t}(${pos(t) + 1})`).join(", ")}।`;
  } else if (kind === "pair") {
    const s = ri(r, 0, 8);
    const k = ri(r, 1, 3);
    terms = [0, 1, 2, 3, 4, 5].map((i) => L(s + k * i) + L(25 - s - k * i));
    en = `First letter moves +${k}; second letter is the opposite letter of the first (A↔Z, B↔Y …).`;
    hi = `पहला अक्षर +${k} चलता है; दूसरा अक्षर पहले का विपरीत अक्षर है (A↔Z, B↔Y …)।`;
  } else if (kind === "inc") {
    const s = ri(r, 0, 4);
    let p = s;
    terms = [L(p)];
    for (let i = 1; i < 6; i++) {
      p += i;
      terms.push(L(p));
    }
    en = `Gaps increase: +1, +2, +3, +4, +5 (${terms.join(", ")}).`;
    hi = `अंतर बढ़ते हैं: +1, +2, +3, +4, +5 (${terms.join(", ")})।`;
  } else {
    const a = ri(r, 0, 6);
    const k1 = ri(r, 1, 3);
    const k2 = ri(r, 2, 4);
    terms = [0, 1, 2, 3, 4, 5].map((i) => L(a + k1 * i) + L(a + 2 + k2 * i) + L(25 - a - k1 * i));
    en = `In each group: 1st letter +${k1}, 2nd letter +${k2}, 3rd letter −${k1}.`;
    hi = `हर समूह में: पहला अक्षर +${k1}, दूसरा +${k2}, तीसरा −${k1}।`;
  }
  const ans = terms[5]!;
  const shift = (t: string, k: number) => t.split("").map((c, i) => (i === 0 ? L(pos(c) + k) : c)).join("");
  const wrong = [shift(ans, 1), shift(ans, -1), ans.length > 1 ? ans.split("").reverse().join("") : L(pos(ans) + 2), ans.length > 1 ? ans.slice(0, -1) + L(pos(ans.slice(-1)) + 1) : L(pos(ans) - 2)];
  return mcq(r, {
    ...R("letter-series"),
    difficulty: d,
    subtopic: "Letter series",
    questionEn: `Select the term that will come next in the series:\n${terms.slice(0, 5).join(", ")}, ?`,
    questionHi: `श्रृंखला में आगे आने वाला पद चुनें:\n${terms.slice(0, 5).join(", ")}, ?`,
    correctEn: ans,
    distractorsEn: wrong,
    explanationEn: `${en}\nNext term: ${ans}.`,
    explanationHi: `${hi}\nअगला पद: ${ans}।`,
    conceptEn: "Write the alphabet positions (A=1 … Z=26) and look at the gaps. Opposite pairs add to 27.",
    conceptHi: "अक्षरों के स्थान (A=1 … Z=26) लिखें और अंतर देखें। विपरीत अक्षरों का योग 27 होता है।",
    idealTimeSec: byDiff(d, [30, 40, 55]),
    meta: { terms },
  });
}

// ------------------------------------------------------------------ coding-decoding
const WORDS = ["CAT", "DOG", "SUN", "PEN", "BOOK", "TREE", "GOLD", "FISH", "MILK", "RAIN", "STAR", "LAMP", "DESK", "ROAD", "KING", "BLUE", "WORD", "PLAN", "MANGO", "TIGER", "WATER", "HOUSE", "TRAIN", "CLOUD", "PAPER", "RIVER", "LIGHT", "PLANT", "BRAIN", "CHAIR"];
export function shiftWord(w: string, k: number): string {
  return w.split("").map((c) => L(pos(c) + k)).join("");
}
export function genCoding(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["shift"], ["shift", "rev", "sum"], ["rev", "alt", "sum"]] as const) as readonly string[]);
  const [w1, w2] = shuffled(r, WORDS.filter((w) => w.length === (r() < 0.5 ? 4 : 5) || w.length === 3)).slice(0, 2) as [string, string];
  if (kind === "sum") {
    const val = (w: string) => w.split("").reduce((a, c) => a + pos(c) + 1, 0);
    const v2 = val(w2);
    return mcq(r, {
      ...R("coding-decoding"), difficulty: d, subtopic: "Number coding",
      questionEn: `In a certain code language, ${w1} is written as ${val(w1)}. How will ${w2} be written in that language?`,
      questionHi: `एक निश्चित कूट भाषा में ${w1} को ${val(w1)} लिखा जाता है। उसी भाषा में ${w2} को कैसे लिखा जाएगा?`,
      correctEn: String(v2), distractorsEn: nearNumbers(r, v2).map(String),
      explanationEn: `Code = sum of alphabet positions. ${w1}: ${w1.split("").map((c) => pos(c) + 1).join(" + ")} = ${val(w1)}.\n${w2}: ${w2.split("").map((c) => pos(c) + 1).join(" + ")} = ${v2}`,
      explanationHi: `कोड = अक्षरों के स्थानों का योग। ${w1}: ${w1.split("").map((c) => pos(c) + 1).join(" + ")} = ${val(w1)}।\n${w2}: ${w2.split("").map((c) => pos(c) + 1).join(" + ")} = ${v2}`,
      idealTimeSec: 40,
    });
  }
  const k = pick(r, [1, 2, 3, -1, -2, 4]);
  const enc = (w: string) => (kind === "shift" ? shiftWord(w, k) : kind === "rev" ? shiftWord(w.split("").reverse().join(""), k) : w.split("").map((c, i) => L(pos(c) + (i % 2 ? -k : k))).join(""));
  const c2 = enc(w2);
  const ruleEn = kind === "shift" ? `each letter moves ${k > 0 ? "+" : ""}${k}` : kind === "rev" ? `the word is reversed and then each letter moves ${k > 0 ? "+" : ""}${k}` : `letters move alternately ${k > 0 ? "+" : ""}${k} and ${-k > 0 ? "+" : ""}${-k}`;
  const ruleHi = kind === "shift" ? `हर अक्षर ${k > 0 ? "+" : ""}${k} चलता है` : kind === "rev" ? `शब्द उल्टा करके हर अक्षर ${k > 0 ? "+" : ""}${k} चलता है` : `अक्षर बारी-बारी से ${k > 0 ? "+" : ""}${k} और ${-k > 0 ? "+" : ""}${-k} चलते हैं`;
  return mcq(r, {
    ...R("coding-decoding"), difficulty: d, subtopic: "Letter coding",
    questionEn: `In a certain code language, ${w1} is written as ${enc(w1)}. How will ${w2} be written in that language?`,
    questionHi: `एक निश्चित कूट भाषा में ${w1} को ${enc(w1)} लिखा जाता है। उसी भाषा में ${w2} को कैसे लिखा जाएगा?`,
    correctEn: c2,
    distractorsEn: [shiftWord(w2, k + 1), shiftWord(w2, -k), c2.split("").reverse().join(""), shiftWord(w2, k + 2), c2.slice(0, -1) + L(pos(c2.slice(-1)) + 1)],
    explanationEn: `Rule: ${ruleEn}.\n${w1} → ${enc(w1)}; applying the same to ${w2} gives ${c2}.`,
    explanationHi: `नियम: ${ruleHi}।\n${w1} → ${enc(w1)}; यही ${w2} पर लगाने से ${c2} मिलता है।`,
    idealTimeSec: byDiff(d, [35, 45, 55]),
    meta: { w1, w2, kind, k },
  });
}

// ------------------------------------------------------------------ direction & distance
const DIRS = [
  { en: "North", hi: "उत्तर", v: [0, 1] },
  { en: "East", hi: "पूर्व", v: [1, 0] },
  { en: "South", hi: "दक्षिण", v: [0, -1] },
  { en: "West", hi: "पश्चिम", v: [-1, 0] },
];
const COMPASS8 = [
  { en: "North", hi: "उत्तर" },
  { en: "North-East", hi: "उत्तर-पूर्व" },
  { en: "East", hi: "पूर्व" },
  { en: "South-East", hi: "दक्षिण-पूर्व" },
  { en: "South", hi: "दक्षिण" },
  { en: "South-West", hi: "दक्षिण-पश्चिम" },
  { en: "West", hi: "पश्चिम" },
  { en: "North-West", hi: "उत्तर-पश्चिम" },
];
export function direction8(dx: number, dy: number): number {
  const ang = (Math.atan2(dx, dy) * 180) / Math.PI;
  return ((Math.round(ang / 45) % 8) + 8) % 8;
}
export function genDirection(r: Rand, d: Diff): GenQuestion {
  for (let tries = 0; tries < 50; tries++) {
    const n = byDiff(d, [3, 4, 5]);
    let h = ri(r, 0, 3);
    let x = 0;
    let y = 0;
    const stepsEn: string[] = [];
    const stepsHi: string[] = [];
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        const right = r() < 0.5;
        h = (h + (right ? 1 : 3)) % 4;
        stepsEn.push(`turns ${right ? "right" : "left"}`);
        stepsHi.push(`${right ? "दाएँ" : "बाएँ"} मुड़ता है`);
      }
      const dist = ri(r, 2, 12);
      x += DIRS[h]!.v[0]! * dist;
      y += DIRS[h]!.v[1]! * dist;
      stepsEn.push(`walks ${dist} km${i === 0 ? ` towards ${DIRS[h]!.en}` : ""}`);
      stepsHi.push(`${i === 0 ? `${DIRS[h]!.hi} की ओर ` : ""}${dist} km चलता है`);
    }
    const dist = Math.hypot(x, y);
    if (!Number.isInteger(dist) || dist === 0) continue;
    const askDir = d !== "EASY" && r() < 0.5;
    const dir = COMPASS8[direction8(x, y)]!;
    const pathEn = `Ramesh starts from his house, ${stepsEn.join(", then ")}.`;
    const pathHi = `रमेश अपने घर से चलकर ${stepsHi.join(", फिर ")}।`;
    const workEn = `Taking East as +x and North as +y, his final position is (${x}, ${y}) from the house.`;
    const workHi = `पूर्व को +x और उत्तर को +y मानें तो अंतिम स्थिति घर से (${x}, ${y}) है।`;
    if (askDir) {
      const wrong = [4, 2, 6, 1, 3].map((o) => COMPASS8[(direction8(x, y) + o) % 8]!);
      return mcq(r, {
        ...R("direction"), difficulty: d, subtopic: "Final direction",
        questionEn: `${pathEn} In which direction is he now from his house?`,
        questionHi: `${pathHi} अब वह अपने घर से किस दिशा में है?`,
        correctEn: dir.en, correctHi: dir.hi,
        distractorsEn: wrong.map((w) => w.en), distractorsHi: wrong.map((w) => w.hi),
        explanationEn: `${workEn}\n${x === 0 ? "" : x > 0 ? "East" : "West"}${x !== 0 && y !== 0 ? " and " : ""}${y === 0 ? "" : y > 0 ? "North" : "South"} ⇒ ${dir.en}.`,
        explanationHi: `${workHi}\nअतः दिशा: ${dir.hi}।`,
        idealTimeSec: 45,
        meta: { x, y },
      });
    }
    return mcq(r, {
      ...R("direction"), difficulty: d, subtopic: "Shortest distance",
      questionEn: `${pathEn} What is the shortest distance between his present position and his house?`,
      questionHi: `${pathHi} उसकी वर्तमान स्थिति और घर के बीच सबसे छोटी दूरी कितनी है?`,
      correctEn: `${dist} km`, distractorsEn: [Math.abs(x) + Math.abs(y), dist + 2, dist + 1, Math.max(1, dist - 1)].map((v) => `${v} km`),
      explanationEn: `${workEn}\nShortest distance = $\\sqrt{(${x})^2 + (${y})^2} = ${dist}$ km`,
      explanationHi: `${workHi}\nसबसे छोटी दूरी = $\\sqrt{(${x})^2 + (${y})^2} = ${dist}$ km`,
      idealTimeSec: 45,
      meta: { x, y },
    });
  }
  return genDirection(r, "EASY");
}

// ------------------------------------------------------------------ order & ranking
export function genRanking(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["total", "fromOther"], ["total", "fromOther", "between"], ["between", "swap"]] as const) as readonly string[]);
  if (kind === "total" || kind === "fromOther") {
    const top = ri(r, 5, 30);
    const bottom = ri(r, 5, 30);
    const total = top + bottom - 1;
    if (kind === "total")
      return mcq(r, {
        ...R("order-ranking"), difficulty: d, subtopic: "Total in a row",
        questionEn: `In a row of students, Aman is ${ord(top)} from the left end and ${ord(bottom)} from the right end. How many students are there in the row?`,
        questionHi: `विद्यार्थियों की एक पंक्ति में अमन बाएँ छोर से ${top}वाँ और दाएँ छोर से ${bottom}वाँ है। पंक्ति में कितने विद्यार्थी हैं?`,
        correctEn: String(total), distractorsEn: [total + 1, total + 2, total - 1, top + bottom + 1].map(String),
        explanationEn: `Total = left position + right position − 1 = ${top} + ${bottom} − 1 = ${total}`,
        explanationHi: `कुल = बाएँ से स्थान + दाएँ से स्थान − 1 = ${top} + ${bottom} − 1 = ${total}`,
        idealTimeSec: 25,
      });
    return mcq(r, {
      ...R("order-ranking"), difficulty: d, subtopic: "Rank from the other end",
      questionEn: `In a class of ${total} students, Neha's rank is ${ord(top)} from the top. What is her rank from the bottom?`,
      questionHi: `${total} विद्यार्थियों की कक्षा में नेहा का स्थान ऊपर से ${top}वाँ है। नीचे से उसका स्थान क्या है?`,
      correctEn: ord(bottom), correctHi: `${bottom}वाँ`,
      distractorsEn: [bottom + 1, bottom - 1, bottom + 2, total - top].map(ord), distractorsHi: [bottom + 1, bottom - 1, bottom + 2, total - top].map((v) => `${v}वाँ`),
      explanationEn: `Rank from bottom = total − rank from top + 1 = ${total} − ${top} + 1 = ${bottom}`,
      explanationHi: `नीचे से स्थान = कुल − ऊपर से स्थान + 1 = ${total} − ${top} + 1 = ${bottom}`,
      idealTimeSec: 25,
    });
  }
  if (kind === "between") {
    const total = ri(r, 30, 60);
    const a = ri(r, 3, 20);
    const b = ri(r, 3, 20);
    const posB = total - b + 1;
    if (posB <= a + 1) return genRanking(r, "EASY");
    const between = posB - a - 1;
    return mcq(r, {
      ...R("order-ranking"), difficulty: d, subtopic: "Persons between",
      questionEn: `In a row of ${total} people, P is ${ord(a)} from the left and Q is ${ord(b)} from the right. How many people are there between P and Q?`,
      questionHi: `${total} लोगों की पंक्ति में P बाएँ से ${a}वाँ और Q दाएँ से ${b}वाँ है। P और Q के बीच कितने लोग हैं?`,
      correctEn: String(between), distractorsEn: [between + 1, between - 1, between + 2, total - a - b].filter((x) => x >= 0).map(String),
      explanationEn: `Q from the left = ${total} − ${b} + 1 = ${posB}.\nPeople between = ${posB} − ${a} − 1 = ${between}`,
      explanationHi: `Q बाएँ से = ${total} − ${b} + 1 = ${posB}।\nबीच में = ${posB} − ${a} − 1 = ${between}`,
      idealTimeSec: 40,
    });
  }
  const a = ri(r, 6, 18);
  const b = ri(r, 8, 20);
  const nb = a + ri(r, 3, 9);
  const total = nb + b - 1;
  return mcq(r, {
    ...R("order-ranking"), difficulty: d, subtopic: "Interchange positions",
    questionEn: `A and B are standing in a row. A is ${ord(a)} from the left and B is ${ord(b)} from the right. When they interchange their positions, A becomes ${ord(nb)} from the left. How many people are in the row?`,
    questionHi: `A और B एक पंक्ति में खड़े हैं। A बाएँ से ${a}वाँ और B दाएँ से ${b}वाँ है। स्थान बदलने पर A बाएँ से ${nb}वाँ हो जाता है। पंक्ति में कितने लोग हैं?`,
    correctEn: String(total), distractorsEn: [total + 1, total - 1, a + b - 1, nb + b].map(String),
    explanationEn: `After the swap A stands at B's old place, which is ${b} from the right and ${nb} from the left.\nTotal = ${nb} + ${b} − 1 = ${total}`,
    explanationHi: `बदलने के बाद A, B के पुराने स्थान पर है, जो दाएँ से ${b}वाँ और बाएँ से ${nb}वाँ है।\nकुल = ${nb} + ${b} − 1 = ${total}`,
    idealTimeSec: 45,
  });
}
function ord(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${s}`;
}

// ------------------------------------------------------------------ number analogy & missing number
export function genAnalogy(r: Rand, d: Diff): GenQuestion {
  const rules: Array<{ f: (n: number) => number; en: string; hi: string; lo: number; hi_: number }> = [
    { f: (n) => n * n, en: "square of the number", hi: "संख्या का वर्ग", lo: 3, hi_: 19 },
    { f: (n) => n ** 3, en: "cube of the number", hi: "संख्या का घन", lo: 2, hi_: 9 },
    { f: (n) => n * n + 1, en: "square + 1", hi: "वर्ग + 1", lo: 3, hi_: 15 },
    { f: (n) => n * n - n, en: "n² − n", hi: "n² − n", lo: 3, hi_: 15 },
    { f: (n) => n ** 3 - 1, en: "cube − 1", hi: "घन − 1", lo: 2, hi_: 9 },
    { f: (n) => n * (n + 1), en: "n × (n + 1)", hi: "n × (n + 1)", lo: 3, hi_: 15 },
    { f: (n) => 2 * n + 3, en: "2n + 3", hi: "2n + 3", lo: 4, hi_: 40 },
  ];
  const rule = pick(r, byDiff(d, [rules.slice(0, 2), rules.slice(0, 5), rules.slice(2)]));
  const a = ri(r, rule.lo, rule.hi_);
  let b = ri(r, rule.lo, rule.hi_);
  if (b === a) b = a + 1;
  const ans = rule.f(b);
  const wrong = rules.filter((x) => x !== rule).map((x) => x.f(b)).concat(nearNumbers(r, ans));
  return mcq(r, {
    ...R("analogy"), difficulty: d, subtopic: "Number analogy",
    questionEn: `Select the number that is related to the third number in the same way as the second number is related to the first.\n${a} : ${rule.f(a)} :: ${b} : ?`,
    questionHi: `वह संख्या चुनें जो तीसरी संख्या से उसी प्रकार संबंधित है जैसे दूसरी संख्या पहली से।\n${a} : ${rule.f(a)} :: ${b} : ?`,
    correctEn: String(ans), distractorsEn: wrong.map(String),
    explanationEn: `Rule: second = ${rule.en}. ${a} → ${rule.f(a)}.\nSo ${b} → ${ans}.`,
    explanationHi: `नियम: दूसरी संख्या = ${rule.hi}। ${a} → ${rule.f(a)}।\nअतः ${b} → ${ans}।`,
    idealTimeSec: 35,
  });
}

export function genMissingNumber(r: Rand, d: Diff): GenQuestion {
  const rules = [
    { f: (a: number, b: number) => a * a + b * b, en: "a² + b²", lo: 1, hi: 9 },
    { f: (a: number, b: number) => a * b + a + b, en: "a × b + a + b", lo: 2, hi: 12 },
    { f: (a: number, b: number) => (a + b) * (a + b), en: "(a + b)²", lo: 1, hi: 7 },
    { f: (a: number, b: number) => a * b - (a - b), en: "a × b − (a − b)", lo: 3, hi: 12 },
    { f: (a: number, b: number) => 2 * a + 3 * b, en: "2a + 3b", lo: 2, hi: 20 },
  ];
  const rule = pick(r, byDiff(d, [[rules[0]!, rules[4]!], rules.slice(0, 4), rules.slice(1)]));
  const rows = [0, 1, 2].map(() => [ri(r, rule.lo, rule.hi), ri(r, rule.lo, rule.hi)] as [number, number]);
  const ans = rule.f(...rows[2]!);
  return mcq(r, {
    ...R("missing-number"), difficulty: d, subtopic: "Number pattern",
    questionEn: `Select the number that can replace the question mark (?) in the following pattern.\n(${rows[0]![0]}, ${rows[0]![1]}, ${rule.f(...rows[0]!)}), (${rows[1]![0]}, ${rows[1]![1]}, ${rule.f(...rows[1]!)}), (${rows[2]![0]}, ${rows[2]![1]}, ?)`,
    questionHi: `निम्नलिखित पैटर्न में प्रश्नचिह्न (?) के स्थान पर आने वाली संख्या चुनें।\n(${rows[0]![0]}, ${rows[0]![1]}, ${rule.f(...rows[0]!)}), (${rows[1]![0]}, ${rows[1]![1]}, ${rule.f(...rows[1]!)}), (${rows[2]![0]}, ${rows[2]![1]}, ?)`,
    correctEn: String(ans), distractorsEn: rules.filter((x) => x !== rule).map((x) => x.f(...rows[2]!)).concat(nearNumbers(r, ans)).map(String),
    explanationEn: `Third number = ${rule.en}: ${rows.slice(0, 2).map(([a, b]) => `${a}, ${b} → ${rule.f(a, b)}`).join("; ")}.\nSo ${rows[2]![0]}, ${rows[2]![1]} → ${ans}.`,
    explanationHi: `तीसरी संख्या = ${rule.en}: ${rows.slice(0, 2).map(([a, b]) => `${a}, ${b} → ${rule.f(a, b)}`).join("; ")}।\nअतः ${rows[2]![0]}, ${rows[2]![1]} → ${ans}।`,
    idealTimeSec: 45,
  });
}

// ------------------------------------------------------------------ classification (numbers / letters)
const isPrime = (n: number) => n > 1 && [...Array(Math.floor(Math.sqrt(n)) + 1).keys()].slice(2).every((k) => n % k !== 0);
export function genClassification(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, ["prime", "square", "mult", "letters"] as const);
  if (kind === "letters") {
    const k = ri(r, 2, 4);
    const groups: string[] = [];
    const starts = shuffled(r, [0, 2, 4, 6, 8, 10, 12, 14]).slice(0, 4);
    for (const s of starts.slice(0, 3)) groups.push(L(s) + L(s + k) + L(s + 2 * k));
    const s = starts[3]!;
    const odd = L(s) + L(s + k) + L(s + 2 * k + 1);
    return mcq(r, {
      ...R("classification"), difficulty: d, subtopic: "Letter cluster odd one out",
      questionEn: "Three of the following four letter-clusters are alike in a certain way and one is different. Select the odd one.",
      questionHi: "निम्नलिखित चार अक्षर-समूहों में से तीन किसी प्रकार एक समान हैं और एक भिन्न है। भिन्न चुनें।",
      correctEn: odd, distractorsEn: groups,
      explanationEn: `In ${groups.join(", ")} each letter is ${k} places after the previous one (+${k}, +${k}). In ${odd} the gaps are +${k}, +${k + 1}.`,
      explanationHi: `${groups.join(", ")} में हर अक्षर पिछले से ${k} स्थान आगे है (+${k}, +${k})। ${odd} में अंतर +${k}, +${k + 1} है।`,
      idealTimeSec: 35,
    });
  }
  let same: number[] = [];
  let odd = 0;
  let en = "";
  let hi = "";
  if (kind === "prime") {
    const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
    same = shuffled(r, primes).slice(0, 3);
    odd = pick(r, [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93]);
    en = `${same.join(", ")} are prime numbers; ${odd} is not (it is divisible by ${[3, 7].find((p) => odd % p === 0) ?? 3}).`;
    hi = `${same.join(", ")} अभाज्य संख्याएँ हैं; ${odd} नहीं है (${[3, 7].find((p) => odd % p === 0) ?? 3} से विभाज्य है)।`;
  } else if (kind === "square") {
    same = shuffled(r, [4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15]).slice(0, 3).map((x) => x * x);
    const s = ri(r, 5, 14);
    odd = s * s + pick(r, [1, 2, -1, 3]);
    en = `${same.join(", ")} are perfect squares; ${odd} is not.`;
    hi = `${same.join(", ")} पूर्ण वर्ग हैं; ${odd} नहीं है।`;
  } else {
    const m = pick(r, [7, 9, 11, 13]);
    same = shuffled(r, [3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map((x) => x * m);
    odd = m * ri(r, 3, 9) + ri(r, 1, m - 1);
    en = `${same.join(", ")} are multiples of ${m}; ${odd} is not.`;
    hi = `${same.join(", ")}, ${m} के गुणज हैं; ${odd} नहीं है।`;
  }
  if (isPrime(odd) && kind === "prime") return genClassification(r, d);
  return mcq(r, {
    ...R("classification"), difficulty: d, subtopic: "Number odd one out",
    questionEn: "Three of the following four numbers are alike in a certain way and one is different. Select the odd one.",
    questionHi: "निम्नलिखित चार संख्याओं में से तीन किसी प्रकार एक समान हैं और एक भिन्न है। भिन्न संख्या चुनें।",
    correctEn: String(odd), distractorsEn: same.map(String),
    explanationEn: en, explanationHi: hi,
    idealTimeSec: 30,
    meta: { kind, same, odd },
  });
}

// ------------------------------------------------------------------ calendar & clock
const WEEK = [
  { en: "Sunday", hi: "रविवार" },
  { en: "Monday", hi: "सोमवार" },
  { en: "Tuesday", hi: "मंगलवार" },
  { en: "Wednesday", hi: "बुधवार" },
  { en: "Thursday", hi: "गुरुवार" },
  { en: "Friday", hi: "शुक्रवार" },
  { en: "Saturday", hi: "शनिवार" },
];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

export function clockAngle(h: number, m: number): number {
  const a = Math.abs(30 * (h % 12) - 5.5 * m);
  return Math.min(a, 360 - a);
}

export function genCalendarClock(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["angle", "after"], ["angle", "after", "date"], ["angle", "date", "date"]] as const) as readonly string[]);
  if (kind === "angle") {
    const h = ri(r, 1, 12);
    const m = pick(r, [0, 10, 15, 20, 30, 40, 45, 50, 5, 25, 35]);
    const ang = clockAngle(h, m);
    return mcq(r, {
      ...R("calendar-clock"), difficulty: d, subtopic: "Angle between hands",
      questionEn: `What is the angle between the hour hand and the minute hand of a clock at ${h}:${String(m).padStart(2, "0")}?`,
      questionHi: `${h}:${String(m).padStart(2, "0")} बजे घड़ी की घंटे और मिनट की सुई के बीच कितना कोण होगा?`,
      correctEn: `${fmtDeg(ang)}°`, distractorsEn: [ang + 5, ang + 15, Math.abs(30 * h - 6 * m) % 360, 360 - ang, ang + 2.5].filter((x) => x !== ang && x >= 0).map((x) => `${fmtDeg(x)}°`),
      explanationEn: `Angle = $|30H - \\frac{11}{2}M| = |30 \\times ${h % 12} - 5.5 \\times ${m}| = ${fmtDeg(Math.abs(30 * (h % 12) - 5.5 * m))}$°${Math.abs(30 * (h % 12) - 5.5 * m) > 180 ? `; the smaller angle is 360 − that = ${fmtDeg(ang)}°` : ""}.`,
      explanationHi: `कोण = $|30H - \\frac{11}{2}M| = |30 \\times ${h % 12} - 5.5 \\times ${m}| = ${fmtDeg(Math.abs(30 * (h % 12) - 5.5 * m))}$°${Math.abs(30 * (h % 12) - 5.5 * m) > 180 ? `; छोटा कोण 360 − वह = ${fmtDeg(ang)}°` : ""}।`,
      idealTimeSec: 35,
      meta: { h, m, ang },
    });
  }
  if (kind === "after") {
    const start = ri(r, 0, 6);
    const n = ri(r, 10, 200);
    const end = (start + n) % 7;
    return mcq(r, {
      ...R("calendar-clock"), difficulty: d, subtopic: "Day after n days",
      questionEn: `If today is ${WEEK[start]!.en}, what day of the week will it be after ${n} days?`,
      questionHi: `यदि आज ${WEEK[start]!.hi} है, तो ${n} दिन बाद सप्ताह का कौन-सा दिन होगा?`,
      correctEn: WEEK[end]!.en, correctHi: WEEK[end]!.hi,
      distractorsEn: [1, 6, 2, 5].map((o) => WEEK[(end + o) % 7]!.en), distractorsHi: [1, 6, 2, 5].map((o) => WEEK[(end + o) % 7]!.hi),
      explanationEn: `${n} ÷ 7 leaves remainder ${n % 7} (odd days). ${WEEK[start]!.en} + ${n % 7} = ${WEEK[end]!.en}.`,
      explanationHi: `${n} ÷ 7 का शेष ${n % 7} (विषम दिन)। ${WEEK[start]!.hi} + ${n % 7} = ${WEEK[end]!.hi}।`,
      idealTimeSec: 25,
    });
  }
  // day of week of a date, given another date in the same year
  const year = ri(r, 2001, 2030);
  const m1 = ri(r, 0, 5);
  const m2 = ri(r, m1 + 1, 11);
  const d1 = ri(r, 1, 28);
  const d2 = ri(r, 1, 28);
  const t1 = Date.UTC(year, m1, d1);
  const t2 = Date.UTC(year, m2, d2);
  const w1 = new Date(t1).getUTCDay();
  const w2 = new Date(t2).getUTCDay();
  const gap = Math.round((t2 - t1) / 86_400_000);
  return mcq(r, {
    ...R("calendar-clock"), difficulty: d, subtopic: "Day of the week",
    questionEn: `If ${d1} ${MONTHS[m1]} ${year} was a ${WEEK[w1]!.en}, what day of the week was ${d2} ${MONTHS[m2]} ${year}?`,
    questionHi: `यदि ${d1} ${MONTHS_HI[m1]} ${year} को ${WEEK[w1]!.hi} था, तो ${d2} ${MONTHS_HI[m2]} ${year} को कौन-सा दिन था?`,
    correctEn: WEEK[w2]!.en, correctHi: WEEK[w2]!.hi,
    distractorsEn: [1, 6, 2, 5].map((o) => WEEK[(w2 + o) % 7]!.en), distractorsHi: [1, 6, 2, 5].map((o) => WEEK[(w2 + o) % 7]!.hi),
    explanationEn: `Days from ${d1} ${MONTHS[m1]} to ${d2} ${MONTHS[m2]} = ${gap} (${year % 4 === 0 ? "leap year: February has 29 days" : "February has 28 days"}).\n${gap} ÷ 7 leaves ${gap % 7} odd day(s): ${WEEK[w1]!.en} + ${gap % 7} = ${WEEK[w2]!.en}.`,
    explanationHi: `${d1} ${MONTHS_HI[m1]} से ${d2} ${MONTHS_HI[m2]} तक दिन = ${gap} (${year % 4 === 0 ? "लीप वर्ष: फ़रवरी 29 दिन" : "फ़रवरी 28 दिन"})।\n${gap} ÷ 7 का शेष ${gap % 7}: ${WEEK[w1]!.hi} + ${gap % 7} = ${WEEK[w2]!.hi}।`,
    idealTimeSec: 50,
    meta: { year, m1, d1, m2, d2, w1, w2 },
  });
}
function fmtDeg(x: number): string {
  return Number.isInteger(x) ? String(x) : x.toFixed(1);
}

// ------------------------------------------------------------------ inequality (banking)
type Sym = ">" | "≥" | "=" | "<" | "≤";
/** Definite relation between chain[i] and chain[j] (i < j) or null when none can be established. */
export function chainRelation(signs: Sym[], i: number, j: number): Sym | null {
  const seg = signs.slice(i, j);
  const up = seg.every((s) => s === ">" || s === "≥" || s === "=");
  const down = seg.every((s) => s === "<" || s === "≤" || s === "=");
  if (seg.every((s) => s === "=")) return "=";
  if (up) return seg.includes(">") ? ">" : "≥";
  if (down) return seg.includes("<") ? "<" : "≤";
  return null;
}
const FLIP: Record<Sym, Sym> = { ">": "<", "<": ">", "≥": "≤", "≤": "≥", "=": "=" };
/** Does the established relation `rel` (a ? b) make the conclusion `c` (a c b) definitely true? */
export function implies(rel: Sym | null, c: Sym): boolean {
  // Exam convention: a conclusion is true only when it states exactly the relation the chain gives.
  return rel !== null && rel === c;
}
/** A weaker form of the established relation (e.g. "≥" when ">" holds) is avoided: exams treat it inconsistently. */
function weaker(rel: Sym | null, c: Sym): boolean {
  if (!rel || rel === c) return false;
  return (c === "≥" && (rel === ">" || rel === "=")) || (c === "≤" && (rel === "<" || rel === "="));
}
const INEQ_OPTS = [
  { en: "Only conclusion I is true", hi: "केवल निष्कर्ष I सत्य है" },
  { en: "Only conclusion II is true", hi: "केवल निष्कर्ष II सत्य है" },
  { en: "Either conclusion I or II is true", hi: "या तो निष्कर्ष I या II सत्य है" },
  { en: "Neither conclusion I nor II is true", hi: "न तो निष्कर्ष I न ही II सत्य है" },
  { en: "Both conclusions I and II are true", hi: "निष्कर्ष I और II दोनों सत्य हैं" },
];
export function genInequality(r: Rand, d: Diff): GenQuestion {
  const vars = shuffled(r, ["P", "Q", "R", "S", "T", "M", "K", "L"]).slice(0, byDiff(d, [4, 5, 6]));
  const signs: Sym[] = vars.slice(1).map(() => pick(r, [">", "≥", "=", "<", "≤", ">", "<"] as Sym[]));
  const chain = vars.map((v, i) => (i < signs.length ? `${v} ${signs[i]} ` : v)).join("");
  const concl = () => {
    let i = ri(r, 0, vars.length - 1);
    let j = ri(r, 0, vars.length - 1);
    if (i === j) j = (i + 2) % vars.length;
    if (i > j) [i, j] = [j, i];
    const rel = chainRelation(signs, i, j);
    let c: Sym = rel && r() < 0.5 ? rel : pick(r, [">", "<", "≥", "≤", "="] as Sym[]);
    if (weaker(rel, c)) c = rel!;
    const swap = r() < 0.4;
    return { i, j, rel, c, text: swap ? `${vars[j]} ${FLIP[c]} ${vars[i]}` : `${vars[i]} ${c} ${vars[j]}` };
  };
  const c1 = concl();
  let c2 = concl();
  // sometimes build a classic either-or pair: same two letters, (a > b) and (a = b) when the chain gives a ≥ b
  const either = signs.some((s) => s === "≥" || s === "≤") && r() < 0.35;
  if (either) {
    for (let i = 0; i < vars.length; i++)
      for (let j = i + 1; j < vars.length; j++) {
        const rel = chainRelation(signs, i, j);
        if (rel === "≥" || rel === "≤") {
          const strict: Sym = rel === "≥" ? ">" : "<";
          c1.i = i; c1.j = j; c1.rel = rel; c1.c = strict; c1.text = `${vars[i]} ${strict} ${vars[j]}`;
          c2 = { i, j, rel, c: "=", text: `${vars[i]} = ${vars[j]}` };
        }
      }
  }
  const t1 = implies(c1.rel, c1.c);
  const t2 = implies(c2.rel, c2.c);
  const isEither = !t1 && !t2 && c1.i === c2.i && c1.j === c2.j && c1.rel !== null && ((c1.rel === "≥" && [c1.c, c2.c].sort().join("") === [">", "="].sort().join("")) || (c1.rel === "≤" && [c1.c, c2.c].sort().join("") === ["<", "="].sort().join("")));
  const ans = t1 && t2 ? 4 : t1 ? 0 : t2 ? 1 : isEither ? 2 : 3;
  const wrong = shuffled(r, [0, 1, 2, 3, 4].filter((x) => x !== ans)).slice(0, 3);
  const why = (c: typeof c1) => (c.rel ? `${vars[c.i]} ${c.rel} ${vars[c.j]} is established, so "${vars[c.i]} ${c.c} ${vars[c.j]}" is ${implies(c.rel, c.c) ? "true" : "not definitely true"}` : `the signs between ${vars[c.i]} and ${vars[c.j]} point in opposite directions, so no relation can be established`);
  const whyHi = (c: typeof c1) => (c.rel ? `${vars[c.i]} ${c.rel} ${vars[c.j]} स्थापित है, अतः "${vars[c.i]} ${c.c} ${vars[c.j]}" ${implies(c.rel, c.c) ? "सत्य है" : "निश्चित रूप से सत्य नहीं"}` : `${vars[c.i]} और ${vars[c.j]} के बीच चिह्न विपरीत दिशा में हैं, अतः कोई संबंध स्थापित नहीं`);
  return mcq(r, {
    ...R("inequality"), difficulty: d, subtopic: "Coded / direct inequality",
    questionEn: `Statement: ${chain}\nConclusions:\nI. ${c1.text}\nII. ${c2.text}`,
    questionHi: `कथन: ${chain}\nनिष्कर्ष:\nI. ${c1.text}\nII. ${c2.text}`,
    correctEn: INEQ_OPTS[ans]!.en, correctHi: INEQ_OPTS[ans]!.hi,
    distractorsEn: wrong.map((w) => INEQ_OPTS[w]!.en), distractorsHi: wrong.map((w) => INEQ_OPTS[w]!.hi),
    explanationEn: `I: ${why(c1)}.\nII: ${why(c2)}.${ans === 2 ? `\nTogether I and II cover ${vars[c1.i]} ${c1.rel} ${vars[c1.j]}, so either I or II is true.` : ""}`,
    explanationHi: `I: ${whyHi(c1)}।\nII: ${whyHi(c2)}।${ans === 2 ? `\nI और II मिलकर ${vars[c1.i]} ${c1.rel} ${vars[c1.j]} बनाते हैं, अतः या तो I या II सत्य है।` : ""}`,
    conceptEn: "A relation holds only when all signs between the two letters point the same way; one strict sign (> or <) makes the result strict.",
    conceptHi: "संबंध तभी बनता है जब दोनों अक्षरों के बीच सभी चिह्न एक ही दिशा में हों; एक भी > या < हो तो परिणाम सख्त (strict) होगा।",
    idealTimeSec: 40,
    meta: { signs, c1, c2, ans },
  });
}

// ------------------------------------------------------------------ dictionary order
const DICT = ["Abacus", "Abandon", "Ability", "Absent", "Accept", "Account", "Achieve", "Acquire", "Action", "Active", "Actual", "Adjust", "Admire", "Advance", "Advice", "Affair", "Afford", "Agency", "Agenda", "Almond", "Alpine", "Amount", "Anchor", "Animal", "Answer", "Appeal", "Arrange", "Arrive", "Artist", "Aspect", "Assume", "Attach", "Attend", "Author", "Ballet", "Banana", "Bandit", "Banner", "Barrel", "Basket", "Battle", "Beacon", "Became", "Before", "Behave", "Belong", "Bridge", "Bright", "Broken", "Bucket", "Budget", "Burden", "Butter", "Button"];
export function genDictionary(r: Rand, d: Diff): GenQuestion {
  const pool = shuffled(r, DICT);
  const prefix = pool[0]!.slice(0, byDiff(d, [1, 2, 2]));
  let words = pool.filter((w) => w.startsWith(prefix)).slice(0, 5);
  if (words.length < 5) words = pool.slice(0, 5);
  const sorted = [...words].sort();
  const k = ri(r, 1, 4);
  const ans = sorted[k]!;
  const ordinal = ["first", "second", "third", "fourth", "fifth"][k]!;
  const ordHi = ["पहला", "दूसरा", "तीसरा", "चौथा", "पाँचवाँ"][k]!;
  return mcq(r, {
    ...R("dictionary-order"), difficulty: d, subtopic: "Dictionary order",
    questionEn: `Arrange the following words in the order in which they appear in an English dictionary. Which word comes ${ordinal}?\n${words.join(", ")}`,
    questionHi: `निम्नलिखित शब्दों को अंग्रेज़ी शब्दकोश के क्रम में व्यवस्थित करें। कौन-सा शब्द ${ordHi} आएगा?\n${words.join(", ")}`,
    correctEn: ans, distractorsEn: sorted.filter((w) => w !== ans),
    explanationEn: `Dictionary order: ${sorted.join(" → ")}.\nThe ${ordinal} word is ${ans}.`,
    explanationHi: `शब्दकोश क्रम: ${sorted.join(" → ")}।\n${ordHi} शब्द ${ans} है।`,
    idealTimeSec: 35,
  });
}
