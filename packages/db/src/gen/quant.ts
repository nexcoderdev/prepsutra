/**
 * Procedural quantitative-aptitude generators. Numbers are chosen so every answer is exact (no rounding),
 * the answer is computed by the program, and the explanation shows the working step by step (KaTeX in $…$).
 */
import type { Diff } from "../mock/assemble";
import { byDiff, fmt, gcd, lcm, mcq, nearNumbers, pick, ri, rs, shuffled, type GenQuestion, type Rand } from "./core";

const Q = (topic: string) => ({ subject: "quant", topic });
const nums = (xs: number[]) => xs.map(fmt);

// ------------------------------------------------------------------ number series (shared with reasoning)
export interface SeriesSpec {
  terms: number[];
  ruleEn: string;
  ruleHi: string;
}

export function makeSeries(r: Rand, d: Diff): SeriesSpec {
  const kind = pick(r, byDiff(d, [["ap", "gp", "sq"], ["ap2", "gp", "sq", "mulAdd", "alt"], ["ap2", "mulAdd", "cube", "alt", "mulInc", "diffGp"]] as const) as readonly string[]);
  const n = 6;
  const t: number[] = [];
  let en = "";
  let hi = "";
  if (kind === "ap") {
    const a = ri(r, 2, 40);
    const dd = ri(r, 3, 15);
    for (let i = 0; i < n; i++) t.push(a + dd * i);
    en = `Each term increases by ${dd}.`;
    hi = `हर पद ${dd} बढ़ता है।`;
  } else if (kind === "ap2") {
    const a = ri(r, 2, 30);
    const d0 = ri(r, 1, 6);
    const e = ri(r, 1, 4);
    t.push(a);
    for (let i = 1; i < n; i++) t.push(t[i - 1]! + d0 + e * (i - 1));
    const diffs = t.slice(1).map((x, i) => x - t[i]!);
    en = `Differences: ${diffs.join(", ")} — they increase by ${e} each time.`;
    hi = `अंतर: ${diffs.join(", ")} — हर बार ${e} बढ़ते हैं।`;
  } else if (kind === "gp") {
    const k = ri(r, 2, 3);
    const a = ri(r, 1, k === 2 ? 9 : 4);
    for (let i = 0; i < n; i++) t.push(a * k ** i);
    en = `Each term is multiplied by ${k}.`;
    hi = `हर पद को ${k} से गुणा किया गया है।`;
  } else if (kind === "sq" || kind === "cube") {
    const p = kind === "sq" ? 2 : 3;
    const s = ri(r, 1, kind === "sq" ? 9 : 4);
    const c = pick(r, [-1, 1, 2, 0, 3]);
    for (let i = 0; i < n; i++) t.push((s + i) ** p + c);
    const word = p === 2 ? "square" : "cube";
    en = `Terms are ${word}s of consecutive numbers ${c === 0 ? "" : c > 0 ? `plus ${c}` : `minus ${-c}`}: $${s}^${p}${c ? (c > 0 ? "+" : "-") + Math.abs(c) : ""}, ${s + 1}^${p}${c ? (c > 0 ? "+" : "-") + Math.abs(c) : ""}, \\ldots$`;
    hi = `पद क्रमागत संख्याओं के ${p === 2 ? "वर्ग" : "घन"} ${c === 0 ? "हैं" : c > 0 ? `+ ${c} हैं` : `− ${-c} हैं`}: $${s}^${p}${c ? (c > 0 ? "+" : "-") + Math.abs(c) : ""}, ${s + 1}^${p}${c ? (c > 0 ? "+" : "-") + Math.abs(c) : ""}, \\ldots$`;
  } else if (kind === "mulAdd") {
    const k = ri(r, 2, 3);
    const c = pick(r, [1, 2, 3, -1, -2]);
    t.push(ri(r, 2, 8));
    for (let i = 1; i < n; i++) t.push(t[i - 1]! * k + c);
    en = `Each term = previous × ${k} ${c > 0 ? "+" : "−"} ${Math.abs(c)}.`;
    hi = `हर पद = पिछला × ${k} ${c > 0 ? "+" : "−"} ${Math.abs(c)}।`;
  } else if (kind === "mulInc") {
    t.push(ri(r, 1, 6));
    for (let i = 1; i < n; i++) t.push(t[i - 1]! * i + i);
    en = "Pattern: ×1 + 1, ×2 + 2, ×3 + 3, ×4 + 4, ×5 + 5.";
    hi = "पैटर्न: ×1 + 1, ×2 + 2, ×3 + 3, ×4 + 4, ×5 + 5।";
  } else if (kind === "diffGp") {
    const a = ri(r, 3, 20);
    const d0 = ri(r, 1, 4);
    t.push(a);
    for (let i = 1; i < n; i++) t.push(t[i - 1]! + d0 * 2 ** (i - 1));
    const diffs = t.slice(1).map((x, i) => x - t[i]!);
    en = `Differences: ${diffs.join(", ")} — each difference doubles.`;
    hi = `अंतर: ${diffs.join(", ")} — हर अंतर दोगुना होता है।`;
  } else {
    const a = ri(r, 5, 30);
    const p = ri(r, 2, 9);
    const q = ri(r, 1, 6);
    t.push(a);
    for (let i = 1; i < n; i++) t.push(i % 2 ? t[i - 1]! + p : t[i - 1]! - q);
    en = `Alternately +${p} and −${q}.`;
    hi = `बारी-बारी से +${p} और −${q}।`;
  }
  return { terms: t, ruleEn: en, ruleHi: hi };
}

export function genNumberSeries(subject: "quant" | "reasoning") {
  return (r: Rand, d: Diff): GenQuestion => {
    const s = makeSeries(r, d);
    const wrongMode = subject === "quant" && d === "HARD" && r() < 0.4;
    if (wrongMode) {
      const i = ri(r, 1, 4);
      const bad = s.terms[i]! + pick(r, [-3, -2, -1, 1, 2, 4]);
      const shown = s.terms.map((x, j) => (j === i ? bad : x));
      const others = shuffled(r, shown.filter((_, j) => j !== i && j > 0));
      return mcq(r, {
        ...Q(subject === "quant" ? "number-series" : "number-series"),
        subject,
        difficulty: d,
        subtopic: "Wrong number",
        questionEn: `Find the wrong number in the series:\n${shown.join(", ")}`,
        questionHi: `श्रृंखला में गलत संख्या ज्ञात करें:\n${shown.join(", ")}`,
        correctEn: String(bad),
        distractorsEn: others.map(String),
        explanationEn: `${s.ruleEn}\nFollowing the rule the term should be ${s.terms[i]}, but ${bad} is given — so ${bad} is wrong.`,
        explanationHi: `${s.ruleHi}\nनियम से यह पद ${s.terms[i]} होना चाहिए, पर ${bad} दिया है — इसलिए ${bad} गलत है।`,
        idealTimeSec: 50,
        meta: { terms: s.terms, wrongIndex: i },
      });
    }
    const missing = d === "EASY" || r() < 0.6 ? s.terms.length - 1 : ri(r, 2, s.terms.length - 2);
    const ans = s.terms[missing]!;
    const shown = s.terms.map((x, j) => (j === missing ? "?" : String(x)));
    return mcq(r, {
      subject,
      topic: "number-series",
      difficulty: d,
      subtopic: "Missing term",
      questionEn: `Find the missing number in the series:\n${shown.join(", ")}`,
      questionHi: `श्रृंखला में लुप्त संख्या ज्ञात करें:\n${shown.join(", ")}`,
      correctEn: String(ans),
      distractorsEn: nearNumbers(r, ans, { allowNeg: true }).map(String),
      explanationEn: `${s.ruleEn}\nSo the missing term = ${ans}.\nSeries: ${s.terms.join(", ")}`,
      explanationHi: `${s.ruleHi}\nअतः लुप्त पद = ${ans}।\nश्रृंखला: ${s.terms.join(", ")}`,
      idealTimeSec: byDiff(d, [30, 45, 60]),
      meta: { terms: s.terms, missing },
    });
  };
}

// ------------------------------------------------------------------ simplification / BODMAS
export function genSimplification(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["bodmas", "pct"], ["bodmas", "pct", "frac"], ["bodmas2", "pct", "frac", "sq"]] as const) as readonly string[]);
  let qEn = "";
  let ans = 0;
  let steps: string[] = [];
  if (kind === "bodmas" || kind === "bodmas2") {
    const e = ri(r, 2, 9);
    const q = ri(r, 2, 12);
    const dvd = e * q;
    const b = ri(r, 3, 15);
    const c = ri(r, 2, 12);
    const a = ri(r, 10, 99);
    const k = kind === "bodmas2" ? ri(r, 2, 6) : 0;
    ans = a + b * c - q + (k ? k * k : 0);
    qEn = `$${a} + ${b} \\times ${c} - ${dvd} \\div ${e}${k ? ` + ${k}^2` : ""} = ?$`;
    steps = [`Division first: $${dvd} \\div ${e} = ${q}$`, `Multiplication: $${b} \\times ${c} = ${b * c}$`, ...(k ? [`Square: $${k}^2 = ${k * k}$`] : []), `Now add/subtract left to right: $${a} + ${b * c} - ${q}${k ? ` + ${k * k}` : ""} = ${ans}$`];
  } else if (kind === "pct") {
    const p = pick(r, [10, 12, 15, 20, 25, 30, 40, 45, 60, 75]);
    const base = ri(r, 2, 30) * (100 / gcd(p, 100));
    const p2 = pick(r, [5, 10, 20, 25, 50]);
    const base2 = ri(r, 2, 40) * (100 / gcd(p2, 100));
    const v1 = (p * base) / 100;
    const v2 = (p2 * base2) / 100;
    ans = v1 + v2;
    qEn = `$${p}\\%$ of ${base} + $${p2}\\%$ of ${base2} = ?`;
    steps = [`$${p}\\%$ of ${base} = $\\frac{${p}}{100} \\times ${base} = ${fmt(v1)}$`, `$${p2}\\%$ of ${base2} = $\\frac{${p2}}{100} \\times ${base2} = ${fmt(v2)}$`, `Sum = ${fmt(v1)} + ${fmt(v2)} = ${fmt(ans)}`];
  } else if (kind === "frac") {
    const den = pick(r, [3, 4, 5, 6, 8]);
    const num = ri(r, 1, den - 1);
    const g = gcd(num, den);
    const base = den * ri(r, 3, 25);
    const m = ri(r, 2, 9);
    ans = (base * num) / den + m * m;
    qEn = `$\\frac{${num / g}}{${den / g}}$ of ${base} + $${m}^2$ = ?`;
    steps = [`$\\frac{${num / g}}{${den / g}} \\times ${base} = ${fmt((base * num) / den)}$`, `$${m}^2 = ${m * m}$`, `Total = ${fmt((base * num) / den)} + ${m * m} = ${fmt(ans)}`];
  } else {
    const a = ri(r, 11, 25);
    const b = ri(r, 2, 9);
    const sq = b * b * ri(r, 1, 1);
    ans = a * a - Math.sqrt(sq) * ri(r, 1, 1) * b + 0;
    ans = a * a - b * b;
    qEn = `$${a}^2 - \\sqrt{${sq * sq}} = ?$`;
    steps = [`$${a}^2 = ${a * a}$`, `$\\sqrt{${sq * sq}} = ${sq}$`, `$${a * a} - ${sq} = ${a * a - sq}$`];
    ans = a * a - sq;
  }
  return mcq(r, {
    ...Q("simplification"),
    difficulty: d,
    subtopic: "BODMAS",
    questionEn: `Simplify: ${qEn}`,
    questionHi: `सरल कीजिए: ${qEn}`,
    correctEn: fmt(ans),
    distractorsEn: nearNumbers(r, ans).map(fmt),
    explanationEn: `Use BODMAS (Brackets, Orders, Division, Multiplication, Addition, Subtraction).\n${steps.join("\n")}\nAnswer: ${fmt(ans)}`,
    explanationHi: `BODMAS नियम (कोष्ठक, घात, भाग, गुणा, जोड़, घटाव) लगाएँ।\n${steps.join("\n")}\nउत्तर: ${fmt(ans)}`,
    conceptEn: "BODMAS: brackets → powers/roots → ÷ and × (left to right) → + and − (left to right).",
    conceptHi: "BODMAS: कोष्ठक → घात/मूल → ÷ और × (बाएँ से दाएँ) → + और − (बाएँ से दाएँ)।",
    idealTimeSec: byDiff(d, [30, 40, 50]),
  });
}

// ------------------------------------------------------------------ approximation
export function genApproximation(r: Rand, d: Diff): GenQuestion {
  const p = pick(r, [10, 20, 25, 40, 50, 60, 75]);
  const base = ri(r, 2, 20) * (100 / gcd(p, 100)) * (p === 75 ? 1 : 1);
  const a = ri(r, 11, 29);
  const b = ri(r, 3, 12);
  const jitter = () => (r() < 0.5 ? "." + pick(r, ["01", "02", "03", "97", "98", "99"]) : "");
  const nb = (n: number) => {
    const j = jitter();
    return j.startsWith(".9") ? `${n - 1}${j}` : `${n}${j}`;
  };
  const exact = (p * base) / 100 + a * b;
  const shown = `${nb(p)}% of ${nb(base)} + ${nb(a)} × ${nb(b)} = ?`;
  return mcq(r, {
    ...Q("approximation"),
    difficulty: d,
    subtopic: "Approximation",
    questionEn: `What approximate value should come in place of the question mark (?)\n${shown}`,
    questionHi: `प्रश्नचिह्न (?) के स्थान पर लगभग कौन-सा मान आएगा?\n${shown}`,
    correctEn: fmt(exact),
    distractorsEn: [exact + 20, exact - 15, exact + 40, exact - 30, exact + 10].filter((x) => x > 0).map(fmt),
    explanationEn: `Round each number to the nearest whole number: ${p}% of ${base} + ${a} × ${b}\n= ${fmt((p * base) / 100)} + ${a * b} = ${fmt(exact)}`,
    explanationHi: `हर संख्या को निकटतम पूर्ण संख्या में बदलें: ${p}% of ${base} + ${a} × ${b}\n= ${fmt((p * base) / 100)} + ${a * b} = ${fmt(exact)}`,
    idealTimeSec: 35,
  });
}

// ------------------------------------------------------------------ percentage
export function genPercentage(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["of", "what", "inc"], ["moreLess", "inc", "pop", "what"], ["moreLess", "pop", "succ", "marks"]] as const) as readonly string[]);
  if (kind === "of" || kind === "what") {
    const p = pick(r, [5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75, 80]);
    const base = ri(r, 2, 40) * (100 / gcd(p, 100));
    const v = (p * base) / 100;
    if (kind === "of")
      return mcq(r, {
        ...Q("percentage"), difficulty: d, subtopic: "Percent of a number",
        questionEn: `What is ${p}% of ${base}?`, questionHi: `${base} का ${p}% कितना है?`,
        correctEn: fmt(v), distractorsEn: nearNumbers(r, v).map(fmt),
        explanationEn: `${p}% of ${base} = $\\frac{${p}}{100} \\times ${base} = ${fmt(v)}$`, explanationHi: `${base} का ${p}% = $\\frac{${p}}{100} \\times ${base} = ${fmt(v)}$`,
        idealTimeSec: 25,
      });
    return mcq(r, {
      ...Q("percentage"), difficulty: d, subtopic: "What percent",
      questionEn: `${fmt(v)} is what percent of ${base}?`, questionHi: `${fmt(v)}, ${base} का कितना प्रतिशत है?`,
      correctEn: `${p}%`, distractorsEn: nearNumbers(r, p, { spread: [5, 10, 2.5, 15] }).map((x) => `${fmt(x)}%`),
      explanationEn: `Percent = $\\frac{${fmt(v)}}{${base}} \\times 100 = ${p}\\%$`, explanationHi: `प्रतिशत = $\\frac{${fmt(v)}}{${base}} \\times 100 = ${p}\\%$`,
      idealTimeSec: 25,
    });
  }
  if (kind === "inc") {
    const p = pick(r, [10, 15, 20, 25, 30, 40]);
    const base = ri(r, 4, 60) * (100 / gcd(p, 100));
    const up = r() < 0.5;
    const v = (base * (100 + (up ? p : -p))) / 100;
    return mcq(r, {
      ...Q("percentage"), difficulty: d, subtopic: "Increase / decrease",
      questionEn: `The price of an item is ${rs(base)}. If it is ${up ? "increased" : "decreased"} by ${p}%, what is the new price?`,
      questionHi: `एक वस्तु का मूल्य ${rs(base)} है। यदि इसे ${p}% ${up ? "बढ़ाया" : "घटाया"} जाए, तो नया मूल्य क्या होगा?`,
      correctEn: rs(v), distractorsEn: [base * (100 + (up ? -p : p)) / 100, v + (base * 5) / 100, v - (base * 5) / 100, (base * p) / 100].map(rs),
      explanationEn: `New price = $${base} \\times \\frac{100 ${up ? "+" : "-"} ${p}}{100} = ${fmt(v)}$, i.e. ${rs(v)}.`,
      explanationHi: `नया मूल्य = $${base} \\times \\frac{100 ${up ? "+" : "-"} ${p}}{100} = ${fmt(v)}$, यानी ${rs(v)}।`,
      idealTimeSec: 30,
    });
  }
  if (kind === "moreLess") {
    const p = pick(r, [20, 25, 50, 60, 100, 150, 300]);
    const less = (p * 100) / (100 + p);
    const frac = `\\frac{${p}}{${100 + p}} \\times 100`;
    return mcq(r, {
      ...Q("percentage"), difficulty: d, subtopic: "More than / less than",
      questionEn: `If A's salary is ${p}% more than B's salary, then B's salary is how much percent less than A's salary?`,
      questionHi: `यदि A का वेतन B के वेतन से ${p}% अधिक है, तो B का वेतन A के वेतन से कितने प्रतिशत कम है?`,
      correctEn: `${fmt(less)}%`, distractorsEn: [`${p}%`, `${fmt(less + 5)}%`, `${fmt(100 - less)}%`, `${fmt(less - 4)}%`],
      explanationEn: `Let B = 100, then A = ${100 + p}. B is less by ${p} on a base of ${100 + p}.\nRequired % = $${frac} = ${fmt(less)}\\%$`,
      explanationHi: `माना B = 100, तो A = ${100 + p}। B, ${100 + p} के आधार पर ${p} कम है।\nअभीष्ट % = $${frac} = ${fmt(less)}\\%$`,
      shortcutEn: `x% more ⇒ the other is $\\frac{x}{100+x} \\times 100\\%$ less.`, shortcutHi: `x% अधिक ⇒ दूसरा $\\frac{x}{100+x} \\times 100\\%$ कम।`,
      idealTimeSec: 40,
    });
  }
  if (kind === "pop") {
    const p = pick(r, [10, 20, 5]);
    const base = p === 5 ? 400 * ri(r, 5, 40) : 100 * ri(r, 20, 400);
    const v = (base * (100 + p) ** 2) / 10000;
    return mcq(r, {
      ...Q("percentage"), difficulty: d, subtopic: "Population growth",
      questionEn: `The population of a town is ${base}. It increases by ${p}% every year. What will be the population after 2 years?`,
      questionHi: `एक कस्बे की जनसंख्या ${base} है। यह हर वर्ष ${p}% बढ़ती है। 2 वर्ष बाद जनसंख्या कितनी होगी?`,
      correctEn: fmt(v), distractorsEn: [base * (1 + (2 * p) / 100), v + base / 100, v - base / 50, (base * (100 + p)) / 100].map(fmt),
      explanationEn: `Population after 2 years = $${base} \\times \\left(1 + \\frac{${p}}{100}\\right)^2 = ${base} \\times \\frac{${100 + p}}{100} \\times \\frac{${100 + p}}{100} = ${fmt(v)}$`,
      explanationHi: `2 वर्ष बाद जनसंख्या = $${base} \\times \\left(1 + \\frac{${p}}{100}\\right)^2 = ${fmt(v)}$`,
      idealTimeSec: 40,
    });
  }
  if (kind === "succ") {
    const a = pick(r, [10, 20, 25, 30, 40, 50]);
    const b = pick(r, [10, 20, 25, 30, 40, 50]);
    const net = a - b - (a * b) / 100;
    const word = net >= 0 ? "increase" : "decrease";
    return mcq(r, {
      ...Q("percentage"), difficulty: d, subtopic: "Successive change",
      questionEn: `The price of a product is first increased by ${a}% and then decreased by ${b}%. What is the net percentage change?`,
      questionHi: `एक उत्पाद का मूल्य पहले ${a}% बढ़ाया और फिर ${b}% घटाया गया। कुल प्रतिशत परिवर्तन क्या है?`,
      correctEn: net === 0 ? "No change" : `${fmt(Math.abs(net))}% ${word}`,
      correctHi: net === 0 ? "कोई परिवर्तन नहीं" : `${fmt(Math.abs(net))}% ${net >= 0 ? "वृद्धि" : "कमी"}`,
      distractorsEn: [`${fmt(Math.abs(a - b) || 5)}% ${a >= b ? "increase" : "decrease"}`, `${fmt(Math.abs(net) + 2)}% ${word}`, `${fmt(Math.abs(net))}% ${net >= 0 ? "decrease" : "increase"}`, `${fmt((a * b) / 100)}% decrease`],
      distractorsHi: [`${fmt(Math.abs(a - b) || 5)}% ${a >= b ? "वृद्धि" : "कमी"}`, `${fmt(Math.abs(net) + 2)}% ${net >= 0 ? "वृद्धि" : "कमी"}`, `${fmt(Math.abs(net))}% ${net >= 0 ? "कमी" : "वृद्धि"}`, `${fmt((a * b) / 100)}% कमी`],
      explanationEn: `Net change = $a + b + \\frac{ab}{100}$ with a = +${a}, b = −${b}:\n$${a} - ${b} - \\frac{${a} \\times ${b}}{100} = ${fmt(net)}\\%$`,
      explanationHi: `कुल परिवर्तन = $a + b + \\frac{ab}{100}$, जहाँ a = +${a}, b = −${b}:\n$${a} - ${b} - \\frac{${a} \\times ${b}}{100} = ${fmt(net)}\\%$`,
      idealTimeSec: 35,
    });
  }
  // marks
  const total = pick(r, [500, 600, 800, 400]);
  const p = pick(r, [35, 40, 33, 36]);
  const pass = (p * total) / 100;
  const fail = ri(r, 10, 40);
  const got = pass - fail;
  return mcq(r, {
    ...Q("percentage"), difficulty: d, subtopic: "Pass marks",
    questionEn: `A student has to score ${p}% marks to pass. He scored ${fmt(got)} marks and failed by ${fail} marks. What are the maximum marks?`,
    questionHi: `पास होने के लिए एक छात्र को ${p}% अंक चाहिए। उसने ${fmt(got)} अंक पाए और ${fail} अंकों से फेल हो गया। अधिकतम अंक कितने हैं?`,
    correctEn: String(total), distractorsEn: nearNumbers(r, total, { spread: [50, 100, 150, 200] }).map(String),
    explanationEn: `Pass marks = ${fmt(got)} + ${fail} = ${fmt(pass)}.\n${p}% of maximum = ${fmt(pass)} ⇒ maximum = $\\frac{${fmt(pass)} \\times 100}{${p}} = ${total}$`,
    explanationHi: `पास अंक = ${fmt(got)} + ${fail} = ${fmt(pass)}।\nअधिकतम का ${p}% = ${fmt(pass)} ⇒ अधिकतम = $\\frac{${fmt(pass)} \\times 100}{${p}} = ${total}$`,
    idealTimeSec: 40,
  });
}

// ------------------------------------------------------------------ profit & loss
export function genProfitLoss(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["sp", "pct"], ["sp", "cp", "pct", "disc"], ["cp", "disc2", "mpPct"]] as const) as readonly string[]);
  const p = pick(r, [5, 10, 12, 15, 20, 25, 30, 40]);
  const cp = ri(r, 3, 60) * (100 / gcd(p, 100)) * (r() < 0.5 ? 1 : 2);
  const profit = r() < 0.65;
  const sp = (cp * (100 + (profit ? p : -p))) / 100;
  const gl = profit ? "profit" : "loss";
  const glHi = profit ? "लाभ" : "हानि";
  if (kind === "sp")
    return mcq(r, {
      ...Q("profit-loss"), difficulty: d, subtopic: "Selling price",
      questionEn: `An article bought for ${rs(cp)} is sold at a ${gl} of ${p}%. Find the selling price.`,
      questionHi: `${rs(cp)} में खरीदी गई वस्तु ${p}% ${glHi} पर बेची जाती है। विक्रय मूल्य ज्ञात करें।`,
      correctEn: rs(sp), distractorsEn: [(cp * (100 + (profit ? -p : p))) / 100, sp + cp / 20, sp - cp / 20, (cp * p) / 100].map(rs),
      explanationEn: `SP = CP × $\\frac{100 ${profit ? "+" : "-"} ${p}}{100} = ${cp} \\times \\frac{${100 + (profit ? p : -p)}}{100} = ${fmt(sp)}$`,
      explanationHi: `विक्रय मूल्य = क्रय मूल्य × $\\frac{100 ${profit ? "+" : "-"} ${p}}{100} = ${cp} \\times \\frac{${100 + (profit ? p : -p)}}{100} = ${fmt(sp)}$`,
      idealTimeSec: 30,
    });
  if (kind === "cp")
    return mcq(r, {
      ...Q("profit-loss"), difficulty: d, subtopic: "Cost price",
      questionEn: `By selling an article for ${rs(sp)}, a shopkeeper makes a ${gl} of ${p}%. What is the cost price?`,
      questionHi: `एक वस्तु को ${rs(sp)} में बेचने पर दुकानदार को ${p}% ${glHi} होता है। क्रय मूल्य क्या है?`,
      correctEn: rs(cp), distractorsEn: [(sp * (100 + (profit ? -p : p))) / 100, cp + cp / 10, cp - cp / 20, cp + cp / 20].map((x) => rs(Math.round(x))),
      explanationEn: `CP = SP × $\\frac{100}{100 ${profit ? "+" : "-"} ${p}} = ${fmt(sp)} \\times \\frac{100}{${100 + (profit ? p : -p)}} = ${cp}$`,
      explanationHi: `क्रय मूल्य = विक्रय मूल्य × $\\frac{100}{100 ${profit ? "+" : "-"} ${p}} = ${fmt(sp)} \\times \\frac{100}{${100 + (profit ? p : -p)}} = ${cp}$`,
      idealTimeSec: 35,
    });
  if (kind === "pct") {
    const c = ri(r, 4, 40) * 10;
    const pp = pick(r, [10, 20, 25, 30, 50]);
    const s = (c * (100 + pp)) / 100;
    return mcq(r, {
      ...Q("profit-loss"), difficulty: d, subtopic: "Profit percent",
      questionEn: `A man buys a watch for ${rs(c)} and sells it for ${rs(s)}. Find his profit percentage.`,
      questionHi: `एक व्यक्ति घड़ी ${rs(c)} में खरीदकर ${rs(s)} में बेचता है। उसका लाभ प्रतिशत ज्ञात करें।`,
      correctEn: `${pp}%`, distractorsEn: [`${fmt(((s - c) / s) * 100)}%`, `${pp + 5}%`, `${pp - 5}%`, `${pp * 2}%`],
      explanationEn: `Profit = ${fmt(s)} − ${c} = ${fmt(s - c)}\nProfit % = $\\frac{${fmt(s - c)}}{${c}} \\times 100 = ${pp}\\%$ (always on cost price)`,
      explanationHi: `लाभ = ${fmt(s)} − ${c} = ${fmt(s - c)}\nलाभ % = $\\frac{${fmt(s - c)}}{${c}} \\times 100 = ${pp}\\%$ (हमेशा क्रय मूल्य पर)`,
      idealTimeSec: 30,
    });
  }
  if (kind === "disc" || kind === "disc2") {
    const mp = ri(r, 4, 50) * 100;
    const a = pick(r, [10, 20, 25]);
    const b = kind === "disc2" ? pick(r, [10, 20, 5]) : 0;
    const v = (mp * (100 - a) * (100 - b)) / 10000;
    return mcq(r, {
      ...Q("profit-loss"), difficulty: d, subtopic: "Discount",
      questionEn: b ? `The marked price of a TV is ${rs(mp)}. Successive discounts of ${a}% and ${b}% are given. Find the selling price.` : `The marked price of a shirt is ${rs(mp)} and a discount of ${a}% is given. Find the selling price.`,
      questionHi: b ? `एक टीवी का अंकित मूल्य ${rs(mp)} है। ${a}% और ${b}% की क्रमागत छूट दी जाती है। विक्रय मूल्य ज्ञात करें।` : `एक शर्ट का अंकित मूल्य ${rs(mp)} है और ${a}% छूट दी जाती है। विक्रय मूल्य ज्ञात करें।`,
      correctEn: rs(v), distractorsEn: [(mp * (100 - a - b)) / 100 + (b ? 0 : mp / 20), v + mp / 50, v - mp / 25, (mp * (a + b)) / 100].map(rs),
      explanationEn: `SP = ${mp}${` × $\\frac{${100 - a}}{100}$`}${b ? ` × $\\frac{${100 - b}}{100}$` : ""} = ${fmt(v)}${b ? "\n(Successive discounts are applied one after another, not added.)" : ""}`,
      explanationHi: `विक्रय मूल्य = ${mp} × $\\frac{${100 - a}}{100}$${b ? ` × $\\frac{${100 - b}}{100}$` : ""} = ${fmt(v)}${b ? "\n(क्रमागत छूट एक के बाद एक लगती है, जोड़ी नहीं जाती।)" : ""}`,
      idealTimeSec: 35,
    });
  }
  // mpPct: marked above CP, discount → profit %
  const up = pick(r, [20, 25, 40, 50]);
  const dis = pick(r, [10, 20]);
  const pr = ((100 + up) * (100 - dis)) / 100 - 100;
  return mcq(r, {
    ...Q("profit-loss"), difficulty: d, subtopic: "Marked price & discount",
    questionEn: `A shopkeeper marks his goods ${up}% above the cost price and allows a discount of ${dis}%. What is his profit percentage?`,
    questionHi: `एक दुकानदार अपने सामान पर क्रय मूल्य से ${up}% अधिक मूल्य अंकित करता है और ${dis}% छूट देता है। उसका लाभ प्रतिशत क्या है?`,
    correctEn: `${fmt(pr)}%`, distractorsEn: [`${up - dis}%`, `${fmt(pr + 2)}%`, `${fmt(pr + 5)}%`, `${fmt(Math.max(1, pr - 3))}%`],
    explanationEn: `Let CP = 100 ⇒ MP = ${100 + up} ⇒ SP = $${100 + up} \\times \\frac{${100 - dis}}{100} = ${fmt(100 + pr)}$\nProfit = ${fmt(pr)}%`,
    explanationHi: `माना क्रय मूल्य = 100 ⇒ अंकित मूल्य = ${100 + up} ⇒ विक्रय मूल्य = $${100 + up} \\times \\frac{${100 - dis}}{100} = ${fmt(100 + pr)}$\nलाभ = ${fmt(pr)}%`,
    idealTimeSec: 40,
  });
}

// ------------------------------------------------------------------ SI / CI
export function genSiCi(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["si", "si"], ["si", "ci"], ["ci", "diff", "siRate"]] as const) as readonly string[]);
  const R = pick(r, [4, 5, 8, 10, 12, 15, 20]);
  if (kind === "si" || kind === "siRate") {
    const P = ri(r, 2, 50) * 500;
    const T = ri(r, 2, 6);
    const si = (P * R * T) / 100;
    if (kind === "siRate")
      return mcq(r, {
        ...Q("si-ci"), difficulty: d, subtopic: "Rate of simple interest",
        questionEn: `A sum of ${rs(P)} earns a simple interest of ${rs(si)} in ${T} years. Find the rate of interest per annum.`,
        questionHi: `${rs(P)} की राशि पर ${T} वर्षों में ${rs(si)} साधारण ब्याज मिलता है। वार्षिक ब्याज दर ज्ञात करें।`,
        correctEn: `${R}%`, distractorsEn: [R + 1, R + 2, R - 1, R * 2].map((x) => `${x}%`),
        explanationEn: `R = $\\frac{SI \\times 100}{P \\times T} = \\frac{${fmt(si)} \\times 100}{${P} \\times ${T}} = ${R}\\%$`,
        explanationHi: `दर = $\\frac{SI \\times 100}{P \\times T} = \\frac{${fmt(si)} \\times 100}{${P} \\times ${T}} = ${R}\\%$`,
        idealTimeSec: 30,
      });
    return mcq(r, {
      ...Q("si-ci"), difficulty: d, subtopic: "Simple interest",
      questionEn: `Find the simple interest on ${rs(P)} at ${R}% per annum for ${T} years.`,
      questionHi: `${rs(P)} पर ${R}% वार्षिक दर से ${T} वर्षों का साधारण ब्याज ज्ञात करें।`,
      correctEn: rs(si), distractorsEn: [si + P / 100, si - (P * R) / 100, si + (P * R) / 100, P + si].map(rs),
      explanationEn: `SI = $\\frac{P \\times R \\times T}{100} = \\frac{${P} \\times ${R} \\times ${T}}{100} = ${fmt(si)}$`,
      explanationHi: `साधारण ब्याज = $\\frac{P \\times R \\times T}{100} = \\frac{${P} \\times ${R} \\times ${T}}{100} = ${fmt(si)}$`,
      idealTimeSec: 25,
    });
  }
  const R2 = pick(r, [5, 10, 20]);
  const P = (R2 === 5 ? 400 : 100) * ri(r, 5, 80);
  const amt = (P * (100 + R2) ** 2) / 10000;
  const ci = amt - P;
  if (kind === "ci")
    return mcq(r, {
      ...Q("si-ci"), difficulty: d, subtopic: "Compound interest",
      questionEn: `Find the compound interest on ${rs(P)} at ${R2}% per annum for 2 years, compounded annually.`,
      questionHi: `${rs(P)} पर ${R2}% वार्षिक दर से 2 वर्षों का चक्रवृद्धि ब्याज (वार्षिक संयोजन) ज्ञात करें।`,
      correctEn: rs(ci), distractorsEn: [(P * R2 * 2) / 100, ci + P / 100, amt, ci - P / 200].map(rs),
      explanationEn: `Amount = $${P}\\left(1+\\frac{${R2}}{100}\\right)^2 = ${fmt(amt)}$\nCI = ${fmt(amt)} − ${P} = ${fmt(ci)}`,
      explanationHi: `मिश्रधन = $${P}\\left(1+\\frac{${R2}}{100}\\right)^2 = ${fmt(amt)}$\nचक्रवृद्धि ब्याज = ${fmt(amt)} − ${P} = ${fmt(ci)}`,
      shortcutEn: `For 2 years: CI = SI + $P\\left(\\frac{R}{100}\\right)^2$.`, shortcutHi: `2 वर्ष के लिए: CI = SI + $P\\left(\\frac{R}{100}\\right)^2$।`,
      idealTimeSec: 40,
    });
  const diff = (P * R2 * R2) / 10000;
  return mcq(r, {
    ...Q("si-ci"), difficulty: d, subtopic: "CI − SI",
    questionEn: `The difference between compound interest and simple interest on a sum for 2 years at ${R2}% per annum is ${rs(diff)}. Find the sum.`,
    questionHi: `किसी राशि पर ${R2}% वार्षिक दर से 2 वर्षों के चक्रवृद्धि और साधारण ब्याज का अंतर ${rs(diff)} है। राशि ज्ञात करें।`,
    correctEn: rs(P), distractorsEn: [P * 2, P / 2, P + P / 4, P - P / 5].map((x) => rs(Math.round(x))),
    explanationEn: `For 2 years, CI − SI = $P\\left(\\frac{R}{100}\\right)^2$\n$${fmt(diff)} = P \\times \\frac{${R2 * R2}}{10000}$ ⇒ P = ${P}`,
    explanationHi: `2 वर्षों के लिए, CI − SI = $P\\left(\\frac{R}{100}\\right)^2$\n$${fmt(diff)} = P \\times \\frac{${R2 * R2}}{10000}$ ⇒ P = ${P}`,
    idealTimeSec: 40,
  });
}

// ------------------------------------------------------------------ ratio & proportion
export function genRatio(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["divide", "fourth"], ["divide", "mean", "add"], ["three", "add", "mean"]] as const) as readonly string[]);
  if (kind === "divide" || kind === "three") {
    const parts = kind === "three" ? [ri(r, 1, 6), ri(r, 1, 6), ri(r, 1, 6)] : [ri(r, 1, 9), ri(r, 1, 9)];
    const g = parts.reduce(gcd);
    const ps = parts.map((x) => x / g);
    if (new Set(ps).size < ps.length) ps[0] = ps[0]! + 1;
    const sum = ps.reduce((a, b) => a + b, 0);
    const unit = ri(r, 5, 200);
    const total = sum * unit;
    const who = ps.length - 1;
    const share = ps[who]! * unit;
    const names = ["A", "B", "C"];
    return mcq(r, {
      ...Q("ratio-proportion"), difficulty: d, subtopic: "Division in a ratio",
      questionEn: `${rs(total)} is divided among ${names.slice(0, ps.length).join(", ").replace(/, ([^,]*)$/, " and $1")} in the ratio ${ps.join(" : ")}. What is ${names[who]}'s share?`,
      questionHi: `${rs(total)} को ${names.slice(0, ps.length).join(", ").replace(/, ([^,]*)$/, " और $1")} में ${ps.join(" : ")} के अनुपात में बाँटा गया। ${names[who]} का हिस्सा कितना है?`,
      correctEn: rs(share), distractorsEn: [ps[0]! * unit, share + unit, share - unit, total - share].filter((x) => x > 0).map(rs),
      explanationEn: `Total parts = ${ps.join(" + ")} = ${sum}; one part = ${total} ÷ ${sum} = ${unit}.\n${names[who]}'s share = ${ps[who]} × ${unit} = ${share}`,
      explanationHi: `कुल भाग = ${ps.join(" + ")} = ${sum}; एक भाग = ${total} ÷ ${sum} = ${unit}।\n${names[who]} का हिस्सा = ${ps[who]} × ${unit} = ${share}`,
      idealTimeSec: 30,
    });
  }
  if (kind === "fourth") {
    const a = ri(r, 2, 9);
    const k = ri(r, 2, 6);
    const b = a * k;
    const c = ri(r, 2, 15);
    const x = c * k;
    return mcq(r, {
      ...Q("ratio-proportion"), difficulty: d, subtopic: "Fourth proportional",
      questionEn: `Find the fourth proportional to ${a}, ${b} and ${c}.`, questionHi: `${a}, ${b} और ${c} का चतुर्थानुपाती ज्ञात करें।`,
      correctEn: String(x), distractorsEn: nearNumbers(r, x).map(String),
      explanationEn: `$${a} : ${b} = ${c} : x$ ⇒ $x = \\frac{${b} \\times ${c}}{${a}} = ${x}$`, explanationHi: `चतुर्थानुपाती: $${a} : ${b} = ${c} : x$ ⇒ $x = \\frac{${b} \\times ${c}}{${a}} = ${x}$`,
      idealTimeSec: 25,
    });
  }
  if (kind === "mean") {
    const p = ri(r, 2, 9);
    let q = ri(r, 2, 9);
    if (q === p) q = p === 9 ? 2 : p + 1;
    const a = p * p * pick(r, [1, 2, 3]);
    const m = a / (p * p);
    const b = q * q * m;
    const x = p * q * m;
    return mcq(r, {
      ...Q("ratio-proportion"), difficulty: d, subtopic: "Mean proportional",
      questionEn: `Find the mean proportional between ${a} and ${b}.`, questionHi: `${a} और ${b} का मध्यानुपाती ज्ञात करें।`,
      correctEn: String(x), distractorsEn: [(a + b) / 2, x + p, x - q, x * 2].filter((v) => v !== x && Number.isInteger(v)).map(String).concat(nearNumbers(r, x).map(String)),
      explanationEn: `Mean proportional = $\\sqrt{${a} \\times ${b}} = \\sqrt{${a * b}} = ${x}$`, explanationHi: `मध्यानुपाती = $\\sqrt{${a} \\times ${b}} = \\sqrt{${a * b}} = ${x}$`,
      idealTimeSec: 25,
    });
  }
  // add: what to add to each term
  const a = ri(r, 2, 9);
  const b = ri(r, a + 2, 20);
  const c = ri(r, 2, 9);
  const dd = ri(r, c + 2, 20);
  // (a+x)(d+x) = (b+x)(c+x)  →  x = (bc − ad)/(a + d − b − c)
  const den = a + dd - b - c;
  if (den === 0 || (b * c - a * dd) % den !== 0 || (b * c - a * dd) / den <= 0) return genRatio(r, d === "HARD" ? "MEDIUM" : d);
  const x = (b * c - a * dd) / den;
  return mcq(r, {
    ...Q("ratio-proportion"), difficulty: d, subtopic: "Number added to make proportion",
    questionEn: `What number must be added to each of ${a}, ${b}, ${c} and ${dd} so that they become proportional?`,
    questionHi: `${a}, ${b}, ${c} और ${dd} में से प्रत्येक में कौन-सी संख्या जोड़ी जाए कि वे समानुपाती हो जाएँ?`,
    correctEn: String(x), distractorsEn: nearNumbers(r, x).map(String),
    explanationEn: `$\\frac{${a}+x}{${b}+x} = \\frac{${c}+x}{${dd}+x}$ ⇒ $(${a}+x)(${dd}+x) = (${b}+x)(${c}+x)$\n⇒ $x = \\frac{${b}\\times${c} - ${a}\\times${dd}}{${a}+${dd}-${b}-${c}} = ${x}$\nCheck: ${a + x} : ${b + x} = ${c + x} : ${dd + x}`,
    explanationHi: `$\\frac{${a}+x}{${b}+x} = \\frac{${c}+x}{${dd}+x}$ ⇒ $x = \\frac{${b}\\times${c} - ${a}\\times${dd}}{${a}+${dd}-${b}-${c}} = ${x}$\nजाँच: ${a + x} : ${b + x} = ${c + x} : ${dd + x}`,
    idealTimeSec: 50,
  });
}

// ------------------------------------------------------------------ average
export function genAverage(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["list", "natural"], ["list", "newMember", "replace"], ["newMember", "replace", "cricket"]] as const) as readonly string[]);
  if (kind === "list") {
    const n = ri(r, 4, 7);
    const avg = ri(r, 10, 90);
    const xs: number[] = [];
    for (let i = 0; i < n - 1; i++) xs.push(avg + ri(r, -9, 9));
    xs.push(avg * n - xs.reduce((a, b) => a + b, 0));
    if (xs[n - 1]! <= 0) return genAverage(r, d);
    return mcq(r, {
      ...Q("average"), difficulty: d, subtopic: "Average of numbers",
      questionEn: `Find the average of ${xs.join(", ")}.`, questionHi: `${xs.join(", ")} का औसत ज्ञात करें।`,
      correctEn: String(avg), distractorsEn: nearNumbers(r, avg).map(String),
      explanationEn: `Sum = ${xs.reduce((a, b) => a + b, 0)}; count = ${n}.\nAverage = ${xs.reduce((a, b) => a + b, 0)} ÷ ${n} = ${avg}`,
      explanationHi: `योग = ${xs.reduce((a, b) => a + b, 0)}; संख्या = ${n}।\nऔसत = ${xs.reduce((a, b) => a + b, 0)} ÷ ${n} = ${avg}`,
      idealTimeSec: 25,
    });
  }
  if (kind === "natural") {
    const n = ri(r, 10, 60);
    const odd = r() < 0.5;
    const v = odd ? n : (n + 1) / 2;
    return mcq(r, {
      ...Q("average"), difficulty: d, subtopic: "Average of natural numbers",
      questionEn: `What is the average of the first ${n} ${odd ? "odd natural numbers" : "natural numbers"}?`,
      questionHi: `पहली ${n} ${odd ? "विषम प्राकृत संख्याओं" : "प्राकृत संख्याओं"} का औसत क्या है?`,
      correctEn: fmt(v), distractorsEn: [v + 1, v - 1, n, n + 1, (n * (n + 1)) / 2].filter((x) => x !== v).map(fmt),
      explanationEn: odd ? `Sum of first n odd numbers = $n^2$, so average = $\\frac{n^2}{n} = n = ${n}$` : `Average of first n natural numbers = $\\frac{n+1}{2} = \\frac{${n + 1}}{2} = ${fmt(v)}$`,
      explanationHi: odd ? `पहली n विषम संख्याओं का योग = $n^2$, अतः औसत = $n = ${n}$` : `पहली n प्राकृत संख्याओं का औसत = $\\frac{n+1}{2} = \\frac{${n + 1}}{2} = ${fmt(v)}$`,
      idealTimeSec: 20,
    });
  }
  if (kind === "newMember") {
    const n = ri(r, 8, 40);
    const avg = ri(r, 20, 60);
    const inc = ri(r, 1, 3);
    const newcomer = avg + inc * (n + 1);
    return mcq(r, {
      ...Q("average"), difficulty: d, subtopic: "New member joins",
      questionEn: `The average age of ${n} students is ${avg} years. When the teacher's age is included, the average increases by ${inc} year${inc > 1 ? "s" : ""}. What is the teacher's age?`,
      questionHi: `${n} छात्रों की औसत आयु ${avg} वर्ष है। शिक्षक की आयु जोड़ने पर औसत ${inc} वर्ष बढ़ जाता है। शिक्षक की आयु क्या है?`,
      correctEn: `${newcomer} years`, correctHi: `${newcomer} वर्ष`,
      distractorsEn: [avg + inc * n, newcomer + inc, newcomer - n, avg + inc].map((x) => `${x} years`),
      distractorsHi: [avg + inc * n, newcomer + inc, newcomer - n, avg + inc].map((x) => `${x} वर्ष`),
      explanationEn: `New total − old total = ${n + 1} × ${avg + inc} − ${n} × ${avg} = ${(n + 1) * (avg + inc)} − ${n * avg} = ${newcomer}`,
      explanationHi: `नया योग − पुराना योग = ${n + 1} × ${avg + inc} − ${n} × ${avg} = ${(n + 1) * (avg + inc)} − ${n * avg} = ${newcomer}`,
      shortcutEn: `Teacher = old average + (increase × new count) = ${avg} + ${inc} × ${n + 1} = ${newcomer}`,
      shortcutHi: `शिक्षक = पुराना औसत + (वृद्धि × नई संख्या) = ${avg} + ${inc} × ${n + 1} = ${newcomer}`,
      idealTimeSec: 40,
    });
  }
  if (kind === "replace") {
    const n = ri(r, 5, 12);
    const inc = pick(r, [1.5, 2, 2.5, 3]);
    const old = ri(r, 45, 75);
    const nw = old + inc * n;
    if (!Number.isInteger(nw)) return genAverage(r, d);
    return mcq(r, {
      ...Q("average"), difficulty: d, subtopic: "Replacement",
      questionEn: `The average weight of ${n} persons increases by ${fmt(inc)} kg when a person weighing ${old} kg is replaced by a new person. What is the weight of the new person?`,
      questionHi: `${old} kg वज़न वाले एक व्यक्ति के स्थान पर नया व्यक्ति आने से ${n} व्यक्तियों का औसत वज़न ${fmt(inc)} kg बढ़ जाता है। नए व्यक्ति का वज़न क्या है?`,
      correctEn: `${nw} kg`, distractorsEn: [nw + n, nw - inc, old + inc, nw + 5].map((x) => `${fmt(x)} kg`),
      explanationEn: `Total increase = ${n} × ${fmt(inc)} = ${fmt(n * inc)} kg.\nNew person = ${old} + ${fmt(n * inc)} = ${nw} kg`,
      explanationHi: `कुल वृद्धि = ${n} × ${fmt(inc)} = ${fmt(n * inc)} kg।\nनया व्यक्ति = ${old} + ${fmt(n * inc)} = ${nw} kg`,
      idealTimeSec: 35,
    });
  }
  const inns = ri(r, 10, 20);
  const avg = ri(r, 25, 45);
  const inc = ri(r, 1, 4);
  const score = avg + inc * (inns + 1);
  return mcq(r, {
    ...Q("average"), difficulty: d, subtopic: "Cricket average",
    questionEn: `A batsman has an average of ${avg} runs after ${inns} innings. How many runs must he score in the next innings to raise his average by ${inc}?`,
    questionHi: `${inns} पारियों के बाद एक बल्लेबाज़ का औसत ${avg} रन है। अपना औसत ${inc} बढ़ाने के लिए अगली पारी में उसे कितने रन बनाने होंगे?`,
    correctEn: String(score), distractorsEn: nearNumbers(r, score, { spread: [1, 3, 5, inns] }).map(String),
    explanationEn: `Required runs = new total − old total = ${inns + 1} × ${avg + inc} − ${inns} × ${avg} = ${score}`,
    explanationHi: `आवश्यक रन = नया योग − पुराना योग = ${inns + 1} × ${avg + inc} − ${inns} × ${avg} = ${score}`,
    idealTimeSec: 40,
  });
}

// ------------------------------------------------------------------ time & work / pipes
export function genTimeWork(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["two"], ["two", "pipes", "leave"], ["three", "pipes", "leave"]] as const) as readonly string[]);
  const pairs: Array<[number, number]> = [[10, 15], [12, 24], [20, 30], [6, 12], [15, 30], [12, 36], [20, 60], [10, 40], [18, 36], [24, 72], [8, 24], [9, 18], [30, 60], [45, 90]];
  if (kind === "two") {
    const [a, b] = pick(r, pairs);
    const t = (a * b) / (a + b);
    return mcq(r, {
      ...Q("time-work"), difficulty: d, subtopic: "Working together",
      questionEn: `A can finish a work in ${a} days and B in ${b} days. In how many days can they finish it working together?`,
      questionHi: `A एक काम ${a} दिनों में और B ${b} दिनों में पूरा कर सकता है। दोनों मिलकर काम कितने दिनों में पूरा करेंगे?`,
      correctEn: `${fmt(t)} days`, correctHi: `${fmt(t)} दिन`,
      distractorsEn: [(a + b) / 2, t + 1, t + 2, Math.max(1, t - 1)].map((x) => `${fmt(x)} days`),
      distractorsHi: [(a + b) / 2, t + 1, t + 2, Math.max(1, t - 1)].map((x) => `${fmt(x)} दिन`),
      explanationEn: `Take total work = LCM(${a}, ${b}) = ${lcm(a, b)} units. A does ${lcm(a, b) / a}/day, B does ${lcm(a, b) / b}/day, together ${lcm(a, b) / a + lcm(a, b) / b}/day.\nTime = ${lcm(a, b)} ÷ ${lcm(a, b) / a + lcm(a, b) / b} = ${fmt(t)} days`,
      explanationHi: `कुल काम = LCM(${a}, ${b}) = ${lcm(a, b)} इकाई। A ${lcm(a, b) / a}/दिन, B ${lcm(a, b) / b}/दिन, साथ में ${lcm(a, b) / a + lcm(a, b) / b}/दिन।\nसमय = ${lcm(a, b)} ÷ ${lcm(a, b) / a + lcm(a, b) / b} = ${fmt(t)} दिन`,
      shortcutEn: `Together = $\\frac{ab}{a+b} = \\frac{${a} \\times ${b}}{${a + b}}$`, shortcutHi: `साथ में = $\\frac{ab}{a+b} = \\frac{${a} \\times ${b}}{${a + b}}$`,
      idealTimeSec: 35,
    });
  }
  if (kind === "three") {
    const base = pick(r, [12, 24, 36, 60]);
    const divs = [2, 3, 4, 6, 12].filter((x) => base % x === 0 && base / x >= 2);
    const [x, y, z] = shuffled(r, divs).slice(0, 3).map((k) => base / k) as [number, number, number];
    const L = [x, y, z].reduce(lcm);
    const rate = L / x + L / y + L / z;
    const t = L / rate;
    return mcq(r, {
      ...Q("time-work"), difficulty: d, subtopic: "Three workers",
      questionEn: `A, B and C can do a work in ${x}, ${y} and ${z} days respectively. In how many days will they finish it working together?`,
      questionHi: `A, B और C एक काम क्रमशः ${x}, ${y} और ${z} दिनों में कर सकते हैं। तीनों मिलकर काम कितने दिनों में पूरा करेंगे?`,
      correctEn: `${fmt(t)} days`, correctHi: `${fmt(t)} दिन`,
      distractorsEn: [t + 1, t * 2, (x + y + z) / 3, t + 0.5].map((v) => `${fmt(v)} days`),
      distractorsHi: [t + 1, t * 2, (x + y + z) / 3, t + 0.5].map((v) => `${fmt(v)} दिन`),
      explanationEn: `Total work = LCM = ${L} units. Daily: ${L / x} + ${L / y} + ${L / z} = ${rate} units.\nTime = ${L} ÷ ${rate} = ${fmt(t)} days`,
      explanationHi: `कुल काम = LCM = ${L} इकाई। प्रतिदिन: ${L / x} + ${L / y} + ${L / z} = ${rate} इकाई।\nसमय = ${L} ÷ ${rate} = ${fmt(t)} दिन`,
      idealTimeSec: 45,
    });
  }
  if (kind === "pipes") {
    const [f, e] = pick(r, [[10, 15], [12, 20], [6, 9], [8, 12], [20, 30], [15, 20], [12, 18]] as Array<[number, number]>);
    const L = lcm(f, e);
    const net = L / f - L / e;
    const t = L / net;
    return mcq(r, {
      ...Q("time-work"), difficulty: d, subtopic: "Pipes & cisterns",
      questionEn: `Pipe A can fill a tank in ${f} hours and pipe B can empty it in ${e} hours. If both are opened together, in how many hours will the empty tank be filled?`,
      questionHi: `नल A एक टंकी को ${f} घंटे में भर सकता है और नल B उसे ${e} घंटे में खाली कर सकता है। दोनों एक साथ खोलने पर खाली टंकी कितने घंटे में भरेगी?`,
      correctEn: `${fmt(t)} hours`, correctHi: `${fmt(t)} घंटे`,
      distractorsEn: [(f * e) / (f + e), t + 2, t - 3, f + e].filter((x) => x > 0).map((x) => `${fmt(x)} hours`),
      distractorsHi: [(f * e) / (f + e), t + 2, t - 3, f + e].filter((x) => x > 0).map((x) => `${fmt(x)} घंटे`),
      explanationEn: `Tank = LCM(${f}, ${e}) = ${L} units. A fills ${L / f}/h, B empties ${L / e}/h ⇒ net ${net}/h.\nTime = ${L} ÷ ${net} = ${fmt(t)} hours`,
      explanationHi: `टंकी = LCM(${f}, ${e}) = ${L} इकाई। A ${L / f}/घंटा भरता है, B ${L / e}/घंटा खाली करता है ⇒ शुद्ध ${net}/घंटा।\nसमय = ${L} ÷ ${net} = ${fmt(t)} घंटे`,
      idealTimeSec: 40,
    });
  }
  // leave: A and B together for k days, then B leaves
  const [a, b] = pick(r, pairs.filter(([x, y]) => (x * y) % (x + y) === 0));
  const L = lcm(a, b);
  const ra = L / a;
  const rb = L / b;
  const k = ri(r, 1, Math.max(1, Math.floor(L / (ra + rb)) - 1));
  const rest = L - k * (ra + rb);
  const t = k + rest / ra;
  return mcq(r, {
    ...Q("time-work"), difficulty: d, subtopic: "One leaves",
    questionEn: `A and B can finish a work in ${a} and ${b} days respectively. They work together for ${k} day${k > 1 ? "s" : ""}, then B leaves. In how many days in all is the work completed?`,
    questionHi: `A और B एक काम क्रमशः ${a} और ${b} दिनों में पूरा कर सकते हैं। दोनों ${k} दिन साथ काम करते हैं, फिर B छोड़ देता है। कुल कितने दिनों में काम पूरा होगा?`,
    correctEn: `${fmt(t)} days`, correctHi: `${fmt(t)} दिन`,
    distractorsEn: [t + 1, t - 1, rest / ra, t + 2].filter((x) => x > 0).map((x) => `${fmt(x)} days`),
    distractorsHi: [t + 1, t - 1, rest / ra, t + 2].filter((x) => x > 0).map((x) => `${fmt(x)} दिन`),
    explanationEn: `Work = LCM = ${L} units; A = ${ra}/day, B = ${rb}/day.\nIn ${k} day(s) together: ${k} × ${ra + rb} = ${k * (ra + rb)} units. Left: ${rest} units.\nA alone: ${rest} ÷ ${ra} = ${fmt(rest / ra)} days. Total = ${k} + ${fmt(rest / ra)} = ${fmt(t)} days`,
    explanationHi: `काम = LCM = ${L} इकाई; A = ${ra}/दिन, B = ${rb}/दिन।\n${k} दिन साथ में: ${k} × ${ra + rb} = ${k * (ra + rb)} इकाई। शेष: ${rest} इकाई।\nA अकेले: ${rest} ÷ ${ra} = ${fmt(rest / ra)} दिन। कुल = ${fmt(t)} दिन`,
    idealTimeSec: 50,
  });
}

// ------------------------------------------------------------------ time, speed & distance
export function genSpeed(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["basic", "pole"], ["pole", "platform", "avg"], ["platform", "relative", "boat", "avg"]] as const) as readonly string[]);
  if (kind === "basic") {
    const kmph = pick(r, [36, 54, 72, 90, 18, 108]);
    const ms = (kmph * 5) / 18;
    return mcq(r, {
      ...Q("speed-distance"), difficulty: d, subtopic: "Unit conversion",
      questionEn: `A car moves at ${kmph} km/h. What is its speed in m/s?`, questionHi: `एक कार ${kmph} km/h की चाल से चलती है। उसकी चाल m/s में क्या है?`,
      correctEn: `${fmt(ms)} m/s`, distractorsEn: [(kmph * 18) / 5, ms + 5, ms - 2, kmph / 2].map((x) => `${fmt(x)} m/s`),
      explanationEn: `km/h → m/s: multiply by $\\frac{5}{18}$. $${kmph} \\times \\frac{5}{18} = ${fmt(ms)}$ m/s`, explanationHi: `km/h → m/s: $\\frac{5}{18}$ से गुणा करें। $${kmph} \\times \\frac{5}{18} = ${fmt(ms)}$ m/s`,
      idealTimeSec: 20,
    });
  }
  if (kind === "pole" || kind === "platform") {
    const kmph = pick(r, [36, 54, 72, 90, 45, 108]);
    const ms = (kmph * 5) / 18;
    const len = ms * ri(r, 6, 20);
    const plat = kind === "platform" ? ms * ri(r, 5, 25) : 0;
    const t = (len + plat) / ms;
    if (!Number.isInteger(len) || !Number.isInteger(plat)) return genSpeed(r, d);
    return mcq(r, {
      ...Q("speed-distance"), difficulty: d, subtopic: kind === "pole" ? "Train crossing a pole" : "Train crossing a platform",
      questionEn: kind === "pole" ? `A train ${len} m long is running at ${kmph} km/h. In how many seconds will it cross an electric pole?` : `A train ${len} m long running at ${kmph} km/h crosses a platform ${plat} m long. How many seconds does it take?`,
      questionHi: kind === "pole" ? `${len} m लंबी एक रेलगाड़ी ${kmph} km/h की चाल से चल रही है। वह एक बिजली के खंभे को कितने सेकंड में पार करेगी?` : `${kmph} km/h की चाल से चल रही ${len} m लंबी रेलगाड़ी ${plat} m लंबे प्लेटफ़ॉर्म को कितने सेकंड में पार करेगी?`,
      correctEn: `${fmt(t)} seconds`, correctHi: `${fmt(t)} सेकंड`,
      distractorsEn: [len / ms, t + 2, t + 5, t - 3].filter((x) => x > 0).map((x) => `${fmt(x)} seconds`),
      distractorsHi: [len / ms, t + 2, t + 5, t - 3].filter((x) => x > 0).map((x) => `${fmt(x)} सेकंड`),
      explanationEn: `Speed = $${kmph} \\times \\frac{5}{18} = ${fmt(ms)}$ m/s. Distance = ${kind === "pole" ? `train length = ${len}` : `${len} + ${plat} = ${len + plat}`} m.\nTime = ${len + plat} ÷ ${fmt(ms)} = ${fmt(t)} s`,
      explanationHi: `चाल = $${kmph} \\times \\frac{5}{18} = ${fmt(ms)}$ m/s। दूरी = ${kind === "pole" ? `रेलगाड़ी की लंबाई = ${len}` : `${len} + ${plat} = ${len + plat}`} m।\nसमय = ${len + plat} ÷ ${fmt(ms)} = ${fmt(t)} सेकंड`,
      idealTimeSec: 35,
    });
  }
  if (kind === "avg") {
    const [u, v] = pick(r, [[40, 60], [30, 60], [60, 90], [20, 30], [36, 45], [40, 120], [30, 70]] as Array<[number, number]>);
    const a = (2 * u * v) / (u + v);
    return mcq(r, {
      ...Q("speed-distance"), difficulty: d, subtopic: "Average speed",
      questionEn: `A person goes from A to B at ${u} km/h and returns at ${v} km/h. What is his average speed for the whole journey?`,
      questionHi: `एक व्यक्ति A से B ${u} km/h से जाता है और ${v} km/h से लौटता है। पूरी यात्रा में उसकी औसत चाल क्या है?`,
      correctEn: `${fmt(a)} km/h`, distractorsEn: [(u + v) / 2, a + 2, a - 3, (u + v) / 2 + 3].map((x) => `${fmt(x)} km/h`),
      explanationEn: `For equal distances: average speed = $\\frac{2uv}{u+v} = \\frac{2 \\times ${u} \\times ${v}}{${u + v}} = ${fmt(a)}$ km/h (not the simple average ${fmt((u + v) / 2)}).`,
      explanationHi: `बराबर दूरी के लिए: औसत चाल = $\\frac{2uv}{u+v} = \\frac{2 \\times ${u} \\times ${v}}{${u + v}} = ${fmt(a)}$ km/h (साधारण औसत ${fmt((u + v) / 2)} नहीं)।`,
      idealTimeSec: 35,
    });
  }
  if (kind === "relative") {
    const s1 = pick(r, [36, 54, 72]);
    const s2 = pick(r, [18, 36, 54, 90]);
    const l1 = ri(r, 10, 30) * 10;
    const l2 = ri(r, 10, 30) * 10;
    const rel = ((s1 + s2) * 5) / 18;
    const t = (l1 + l2) / rel;
    if (!Number.isInteger(t * 10)) return genSpeed(r, d);
    return mcq(r, {
      ...Q("speed-distance"), difficulty: d, subtopic: "Trains in opposite directions",
      questionEn: `Two trains ${l1} m and ${l2} m long run at ${s1} km/h and ${s2} km/h in opposite directions. How long will they take to cross each other?`,
      questionHi: `${l1} m और ${l2} m लंबी दो रेलगाड़ियाँ विपरीत दिशाओं में ${s1} km/h और ${s2} km/h से चल रही हैं। एक-दूसरे को पार करने में कितना समय लगेगा?`,
      correctEn: `${fmt(t)} seconds`, correctHi: `${fmt(t)} सेकंड`,
      distractorsEn: [(l1 + l2) / ((Math.abs(s1 - s2) || 18) * 5 / 18), t + 2, t + 4, t - 2].filter((x) => x > 0).map((x) => `${fmt(x)} seconds`),
      distractorsHi: [(l1 + l2) / ((Math.abs(s1 - s2) || 18) * 5 / 18), t + 2, t + 4, t - 2].filter((x) => x > 0).map((x) => `${fmt(x)} सेकंड`),
      explanationEn: `Opposite directions ⇒ relative speed = ${s1} + ${s2} = ${s1 + s2} km/h = $${s1 + s2} \\times \\frac{5}{18} = ${fmt(rel)}$ m/s.\nDistance = ${l1} + ${l2} = ${l1 + l2} m. Time = ${l1 + l2} ÷ ${fmt(rel)} = ${fmt(t)} s`,
      explanationHi: `विपरीत दिशा ⇒ सापेक्ष चाल = ${s1} + ${s2} = ${s1 + s2} km/h = ${fmt(rel)} m/s।\nदूरी = ${l1 + l2} m। समय = ${l1 + l2} ÷ ${fmt(rel)} = ${fmt(t)} सेकंड`,
      idealTimeSec: 45,
    });
  }
  const b = ri(r, 6, 15);
  const s = ri(r, 1, Math.min(5, b - 2));
  const dist = (b * b - s * s) * ri(r, 1, 2);
  const t = dist / (b - s) + dist / (b + s);
  return mcq(r, {
    ...Q("speed-distance"), difficulty: d, subtopic: "Boats & streams",
    questionEn: `The speed of a boat in still water is ${b} km/h and the speed of the stream is ${s} km/h. How much time will it take to go ${dist} km upstream and come back?`,
    questionHi: `शांत जल में नाव की चाल ${b} km/h और धारा की चाल ${s} km/h है। धारा के विरुद्ध ${dist} km जाकर वापस आने में कितना समय लगेगा?`,
    correctEn: `${fmt(t)} hours`, correctHi: `${fmt(t)} घंटे`,
    distractorsEn: [(2 * dist) / b, t + 1, t - 1, dist / (b - s)].filter((x) => x > 0).map((x) => `${fmt(x)} hours`),
    distractorsHi: [(2 * dist) / b, t + 1, t - 1, dist / (b - s)].filter((x) => x > 0).map((x) => `${fmt(x)} घंटे`),
    explanationEn: `Upstream speed = ${b} − ${s} = ${b - s} km/h; downstream = ${b} + ${s} = ${b + s} km/h.\nTime = ${dist}/${b - s} + ${dist}/${b + s} = ${fmt(dist / (b - s))} + ${fmt(dist / (b + s))} = ${fmt(t)} h`,
    explanationHi: `धारा के विरुद्ध चाल = ${b - s} km/h; धारा के साथ = ${b + s} km/h।\nसमय = ${dist}/${b - s} + ${dist}/${b + s} = ${fmt(t)} घंटे`,
    idealTimeSec: 45,
  });
}

// ------------------------------------------------------------------ HCF & LCM, number system
export function genHcfLcm(r: Rand, d: Diff): GenQuestion {
  const h = ri(r, 2, 15);
  const a = h * ri(r, 2, 9);
  let b = h * ri(r, 2, 9);
  if (b === a) b += h;
  const H = gcd(a, b);
  const L = lcm(a, b);
  const askH = r() < 0.5;
  if (d === "HARD") {
    return mcq(r, {
      ...Q("hcf-lcm"), difficulty: d, subtopic: "Product rule",
      questionEn: `The HCF of two numbers is ${H} and their LCM is ${L}. If one number is ${a}, find the other.`,
      questionHi: `दो संख्याओं का म.स. ${H} और ल.स. ${L} है। यदि एक संख्या ${a} है, तो दूसरी ज्ञात करें।`,
      correctEn: String(b), distractorsEn: nearNumbers(r, b, { spread: [H, 2 * H, 3 * H, 1] }).map(String),
      explanationEn: `Product of two numbers = HCF × LCM ⇒ other = $\\frac{${H} \\times ${L}}{${a}} = ${b}$`, explanationHi: `दो संख्याओं का गुणनफल = म.स. × ल.स. ⇒ दूसरी = $\\frac{${H} \\times ${L}}{${a}} = ${b}$`,
      idealTimeSec: 30,
    });
  }
  const ans = askH ? H : L;
  return mcq(r, {
    ...Q("hcf-lcm"), difficulty: d, subtopic: askH ? "HCF" : "LCM",
    questionEn: `Find the ${askH ? "HCF" : "LCM"} of ${a} and ${b}.`, questionHi: `${a} और ${b} का ${askH ? "म.स. (HCF)" : "ल.स. (LCM)"} ज्ञात करें।`,
    correctEn: String(ans), distractorsEn: (askH ? [L, H * 2, Math.max(1, H / 2 | 0) || H + 1, H + 1] : [H, L * 2, L / 2, a * b]).filter((x) => Number.isInteger(x) && x !== ans).map(String).concat(nearNumbers(r, ans).map(String)),
    explanationEn: `${a} = ${H} × ${a / H}, ${b} = ${H} × ${b / H} (${a / H} and ${b / H} have no common factor).\nHCF = ${H}; LCM = ${H} × ${a / H} × ${b / H} = ${L}`,
    explanationHi: `${a} = ${H} × ${a / H}, ${b} = ${H} × ${b / H} (${a / H} और ${b / H} में कोई उभयनिष्ठ गुणनखंड नहीं)।\nम.स. = ${H}; ल.स. = ${H} × ${a / H} × ${b / H} = ${L}`,
    idealTimeSec: 30,
  });
}

export function genNumberSystem(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, ["unit", "rem", "factors"] as const);
  if (kind === "unit") {
    const base = ri(r, 12, 99);
    const exp = ri(r, 20, 150);
    const last = base % 10;
    const cyc: number[] = [];
    let v = last;
    do {
      cyc.push(v);
      v = (v * last) % 10;
    } while (!cyc.includes(v));
    const start = cyc.indexOf(v);
    const period = cyc.length - start;
    const idx = exp - 1 < start ? exp - 1 : start + ((exp - 1 - start) % period);
    const ans = cyc[idx]!;
    return mcq(r, {
      ...Q("number-system"), difficulty: d, subtopic: "Unit digit",
      questionEn: `What is the unit digit of $${base}^{${exp}}$?`, questionHi: `$${base}^{${exp}}$ का इकाई अंक क्या है?`,
      correctEn: String(ans), distractorsEn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== ans).sort(() => r() - 0.5).map(String),
      explanationEn: `Only the last digit ${last} matters. Powers of ${last} end in the cycle ${cyc.slice(start).join(", ")} (length ${period}).\n${exp} gives position ${((exp - 1 - start) % period) + 1} in the cycle ⇒ unit digit ${ans}.`,
      explanationHi: `केवल अंतिम अंक ${last} देखें। ${last} की घातों के अंतिम अंक का चक्र ${cyc.slice(start).join(", ")} (लंबाई ${period}) है।\n${exp} चक्र में स्थान ${((exp - 1 - start) % period) + 1} देता है ⇒ इकाई अंक ${ans}।`,
      idealTimeSec: 30,
    });
  }
  if (kind === "rem") {
    const dv = ri(r, 7, 23);
    const q = ri(r, 20, 400);
    const rm = ri(r, 1, dv - 1);
    const n = dv * q + rm;
    return mcq(r, {
      ...Q("number-system"), difficulty: d, subtopic: "Remainder",
      questionEn: `What is the remainder when ${n} is divided by ${dv}?`, questionHi: `${n} को ${dv} से भाग देने पर शेषफल क्या होगा?`,
      correctEn: String(rm), distractorsEn: nearNumbers(r, rm).filter((x) => x < dv).map(String).concat([String((rm + 3) % dv || dv - 1), String((rm + 5) % dv || 1)]),
      explanationEn: `${dv} × ${q} = ${dv * q}; ${n} − ${dv * q} = ${rm}. Remainder = ${rm}`, explanationHi: `${dv} × ${q} = ${dv * q}; ${n} − ${dv * q} = ${rm}। शेषफल = ${rm}`,
      idealTimeSec: 25,
    });
  }
  const p = pick(r, [[2, 3], [2, 5], [3, 5], [2, 7], [2, 3, 5]] as number[][]);
  const e = p.map(() => ri(r, 1, 3));
  const n = p.reduce((acc, x, i) => acc * x ** e[i]!, 1);
  const ans = e.reduce((acc, x) => acc * (x + 1), 1);
  const fac = p.map((x, i) => `${x}^{${e[i]}}`).join(" \\times ");
  return mcq(r, {
    ...Q("number-system"), difficulty: d, subtopic: "Number of factors",
    questionEn: `How many factors (divisors) does ${n} have?`, questionHi: `${n} के कितने गुणनखंड (भाजक) हैं?`,
    correctEn: String(ans), distractorsEn: nearNumbers(r, ans).map(String),
    explanationEn: `$${n} = ${fac}$. Number of factors = ${e.map((x) => `(${x}+1)`).join(" × ")} = ${ans}`, explanationHi: `$${n} = ${fac}$। गुणनखंडों की संख्या = ${e.map((x) => `(${x}+1)`).join(" × ")} = ${ans}`,
    idealTimeSec: 30,
  });
}

// ------------------------------------------------------------------ ages, partnership, mixture, mensuration
export function genAges(r: Rand, d: Diff): GenQuestion {
  const k = ri(r, 3, 12);
  const [a, b] = pick(r, [[3, 4], [4, 5], [5, 7], [2, 3], [3, 5], [5, 6], [7, 9]] as Array<[number, number]>);
  const n = ri(r, 3, 12);
  const [c, e] = [a * k + n, b * k + n];
  const g = gcd(c, e);
  return mcq(r, {
    ...Q("ages"), difficulty: d, subtopic: "Ratio of ages",
    questionEn: `The present ages of Ravi and Sohan are in the ratio ${a} : ${b}. After ${n} years, the ratio will be ${c / g} : ${e / g}. What is Ravi's present age?`,
    questionHi: `रवि और सोहन की वर्तमान आयु का अनुपात ${a} : ${b} है। ${n} वर्ष बाद यह अनुपात ${c / g} : ${e / g} होगा। रवि की वर्तमान आयु क्या है?`,
    correctEn: `${a * k} years`, correctHi: `${a * k} वर्ष`,
    distractorsEn: [b * k, a * k + n, a * (k + 1), a * k - 2].map((x) => `${x} years`),
    distractorsHi: [b * k, a * k + n, a * (k + 1), a * k - 2].map((x) => `${x} वर्ष`),
    explanationEn: `Let ages be ${a}x and ${b}x. $\\frac{${a}x + ${n}}{${b}x + ${n}} = \\frac{${c / g}}{${e / g}}$ ⇒ x = ${k}.\nRavi = ${a} × ${k} = ${a * k} years`,
    explanationHi: `माना आयु ${a}x और ${b}x। $\\frac{${a}x + ${n}}{${b}x + ${n}} = \\frac{${c / g}}{${e / g}}$ ⇒ x = ${k}।\nरवि = ${a} × ${k} = ${a * k} वर्ष`,
    idealTimeSec: 45,
  });
}

export function genPartnership(r: Rand, d: Diff): GenQuestion {
  const ca = ri(r, 2, 9) * 1000;
  const cb = ri(r, 2, 9) * 1000;
  const ta = 12;
  const tb = pick(r, [6, 8, 9, 12]);
  const sa = ca * ta;
  const sb = cb * tb;
  const g = gcd(sa, sb);
  const unit = ri(r, 50, 600);
  const total = (sa / g + sb / g) * unit;
  const shareB = (sb / g) * unit;
  return mcq(r, {
    ...Q("partnership"), difficulty: d, subtopic: "Capital × time",
    questionEn: `A starts a business with ${rs(ca)}. B joins after ${12 - tb} months with ${rs(cb)}.${tb === 12 ? " (B joins at the start.)" : ""} Out of a year-end profit of ${rs(total)}, what is B's share?`,
    questionHi: `A ${rs(ca)} से व्यापार शुरू करता है। B ${12 - tb} महीने बाद ${rs(cb)} लगाकर जुड़ता है।${tb === 12 ? " (B शुरू में ही जुड़ता है।)" : ""} वर्ष के अंत में ${rs(total)} के लाभ में B का हिस्सा कितना है?`,
    correctEn: rs(shareB), distractorsEn: [total - shareB, (total * cb) / (ca + cb), shareB + unit, shareB - unit].filter((x) => x > 0).map((x) => rs(Math.round(x))),
    explanationEn: `Profit ratio = capital × months = ${ca} × ${ta} : ${cb} × ${tb} = ${sa / g} : ${sb / g}.\nB's share = $\\frac{${sb / g}}{${sa / g + sb / g}} \\times ${total} = ${shareB}$`,
    explanationHi: `लाभ अनुपात = पूँजी × महीने = ${ca} × ${ta} : ${cb} × ${tb} = ${sa / g} : ${sb / g}।\nB का हिस्सा = $\\frac{${sb / g}}{${sa / g + sb / g}} \\times ${total} = ${shareB}$`,
    idealTimeSec: 45,
  });
}

export function genMixture(r: Rand, d: Diff): GenQuestion {
  const c1 = ri(r, 10, 30);
  const c2 = c1 + ri(r, 4, 20);
  const m = ri(r, c1 + 1, c2 - 1);
  const x = c2 - m;
  const y = m - c1;
  const g = gcd(x, y);
  return mcq(r, {
    ...Q("mixture-alligation"), difficulty: d, subtopic: "Alligation",
    questionEn: `In what ratio must rice at Rs ${c1}/kg be mixed with rice at Rs ${c2}/kg so that the mixture costs Rs ${m}/kg?`,
    questionHi: `Rs ${c1}/kg वाले चावल को Rs ${c2}/kg वाले चावल के साथ किस अनुपात में मिलाया जाए कि मिश्रण Rs ${m}/kg का हो?`,
    correctEn: `${x / g} : ${y / g}`, distractorsEn: [`${y / g} : ${x / g}`, `${x / g + 1} : ${y / g}`, `${x / g} : ${y / g + 1}`, `${c1} : ${c2}`],
    explanationEn: `Alligation: (dearer − mean) : (mean − cheaper) = (${c2} − ${m}) : (${m} − ${c1}) = ${x} : ${y}${g > 1 ? ` = ${x / g} : ${y / g}` : ""}`,
    explanationHi: `एलीगेशन: (महँगा − औसत) : (औसत − सस्ता) = (${c2} − ${m}) : (${m} − ${c1}) = ${x} : ${y}${g > 1 ? ` = ${x / g} : ${y / g}` : ""}`,
    idealTimeSec: 35,
  });
}

export function genMensuration(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["rect", "circle"], ["circle", "cyl", "cube"], ["cyl", "cone", "sphere"]] as const) as readonly string[]);
  if (kind === "rect") {
    const l = ri(r, 5, 40);
    const b = ri(r, 3, l);
    return mcq(r, {
      ...Q("mensuration"), difficulty: d, subtopic: "Rectangle",
      questionEn: `The perimeter of a rectangle is ${2 * (l + b)} cm and its length is ${l} cm. Find its area.`, questionHi: `एक आयत का परिमाप ${2 * (l + b)} cm और लंबाई ${l} cm है। उसका क्षेत्रफल ज्ञात करें।`,
      correctEn: `${l * b} cm²`, distractorsEn: [l * b + l, l * b - b, 2 * (l + b), (l + 1) * b].map((x) => `${x} cm²`),
      explanationEn: `Breadth = ${2 * (l + b)}/2 − ${l} = ${b} cm. Area = ${l} × ${b} = ${l * b} cm²`, explanationHi: `चौड़ाई = ${2 * (l + b)}/2 − ${l} = ${b} cm। क्षेत्रफल = ${l} × ${b} = ${l * b} cm²`,
      idealTimeSec: 30,
    });
  }
  const rr = 7 * ri(r, 1, 4);
  const h = ri(r, 2, 20);
  if (kind === "circle") {
    const area = (22 / 7) * rr * rr;
    return mcq(r, {
      ...Q("mensuration"), difficulty: d, subtopic: "Circle",
      questionEn: `The circumference of a circle is ${(2 * 22 * rr) / 7} cm. Find its area. (Take $\\pi = \\frac{22}{7}$)`, questionHi: `एक वृत्त की परिधि ${(2 * 22 * rr) / 7} cm है। उसका क्षेत्रफल ज्ञात करें। ($\\pi = \\frac{22}{7}$ लें)`,
      correctEn: `${fmt(area)} cm²`, distractorsEn: [area * 2, area / 2, (2 * 22 * rr) / 7, area + 22].map((x) => `${fmt(x)} cm²`),
      explanationEn: `$2\\pi r = ${(2 * 22 * rr) / 7}$ ⇒ r = ${rr} cm. Area = $\\pi r^2 = \\frac{22}{7} \\times ${rr}^2 = ${fmt(area)}$ cm²`, explanationHi: `$2\\pi r = ${(2 * 22 * rr) / 7}$ ⇒ r = ${rr} cm। क्षेत्रफल = $\\pi r^2 = ${fmt(area)}$ cm²`,
      idealTimeSec: 35,
    });
  }
  if (kind === "cube") {
    const a = ri(r, 2, 15);
    return mcq(r, {
      ...Q("mensuration"), difficulty: d, subtopic: "Cube",
      questionEn: `The total surface area of a cube is ${6 * a * a} cm². Find its volume.`, questionHi: `एक घन का संपूर्ण पृष्ठीय क्षेत्रफल ${6 * a * a} cm² है। उसका आयतन ज्ञात करें।`,
      correctEn: `${a ** 3} cm³`, distractorsEn: [a * a * 6, (a + 1) ** 3, a ** 3 - a, 4 * a * a].map((x) => `${x} cm³`),
      explanationEn: `$6a^2 = ${6 * a * a}$ ⇒ $a = ${a}$ cm. Volume = $a^3 = ${a ** 3}$ cm³`, explanationHi: `$6a^2 = ${6 * a * a}$ ⇒ $a = ${a}$ cm। आयतन = $a^3 = ${a ** 3}$ cm³`,
      idealTimeSec: 30,
    });
  }
  const pi = 22 / 7;
  const vol = kind === "cyl" ? pi * rr * rr * h : kind === "cone" ? (pi * rr * rr * h) / 3 : (4 / 3) * pi * rr ** 3;
  if (!Number.isInteger(vol)) return genMensuration(r, "MEDIUM");
  const name = kind === "cyl" ? ["cylinder", "बेलन"] : kind === "cone" ? ["cone", "शंकु"] : ["sphere", "गोला"];
  const formula = kind === "cyl" ? "\\pi r^2 h" : kind === "cone" ? "\\frac{1}{3}\\pi r^2 h" : "\\frac{4}{3}\\pi r^3";
  return mcq(r, {
    ...Q("mensuration"), difficulty: d, subtopic: name[0]!,
    questionEn: kind === "sphere" ? `Find the volume of a sphere of radius ${rr} cm. (Take $\\pi = \\frac{22}{7}$)` : `Find the volume of a ${name[0]} with radius ${rr} cm and height ${h} cm. (Take $\\pi = \\frac{22}{7}$)`,
    questionHi: kind === "sphere" ? `${rr} cm त्रिज्या वाले गोले का आयतन ज्ञात करें। ($\\pi = \\frac{22}{7}$ लें)` : `${rr} cm त्रिज्या और ${h} cm ऊँचाई वाले ${name[1]} का आयतन ज्ञात करें। ($\\pi = \\frac{22}{7}$ लें)`,
    correctEn: `${fmt(vol)} cm³`, distractorsEn: [vol * 2, vol / 2 + 11, vol + 22, vol * 3].map((x) => `${fmt(Math.round(x))} cm³`),
    explanationEn: `Volume = $${formula}$ = ${fmt(vol)} cm³ (with r = ${rr}${kind === "sphere" ? "" : `, h = ${h}`}).`,
    explanationHi: `आयतन = $${formula}$ = ${fmt(vol)} cm³ (r = ${rr}${kind === "sphere" ? "" : `, h = ${h}`})।`,
    idealTimeSec: 40,
  });
}

// ------------------------------------------------------------------ quadratic equations (banking)
const REL = [
  { en: "x > y", hi: "x > y" },
  { en: "x < y", hi: "x < y" },
  { en: "x ≥ y", hi: "x ≥ y" },
  { en: "x ≤ y", hi: "x ≤ y" },
  { en: "x = y or no relation can be established", hi: "x = y या संबंध स्थापित नहीं किया जा सकता" },
];

/** Relation between every root of x and every root of y. */
export function rootRelation(xs: number[], ys: number[]): number {
  const pairs = xs.flatMap((x) => ys.map((y) => x - y));
  if (pairs.every((v) => v > 0)) return 0;
  if (pairs.every((v) => v < 0)) return 1;
  if (pairs.every((v) => v >= 0)) return 2;
  if (pairs.every((v) => v <= 0)) return 3;
  return 4;
}

export function genQuadratic(r: Rand, d: Diff): GenQuestion {
  const roots = () => {
    const a = ri(r, -9, 9) || 2;
    let b = ri(r, -9, 9) || -3;
    if (b === a) b += 1;
    return [a, b];
  };
  const xs = roots();
  const ys = roots();
  const eq = (v: string, [p, q]: number[]) => {
    const s = -(p! + q!);
    const t = p! * q!;
    return `$${v}^2 ${s >= 0 ? "+" : "-"} ${Math.abs(s)}${v} ${t >= 0 ? "+" : "-"} ${Math.abs(t)} = 0$`.replace(/ \+ 0[a-z]/, "").replace(/\+ 1([xy])/, "+ $1").replace(/- 1([xy])/, "- $1");
  };
  const rel = rootRelation(xs, ys);
  const wrong = shuffled(r, [0, 1, 2, 3, 4].filter((i) => i !== rel)).slice(0, 3);
  return mcq(r, {
    ...Q("quadratic"), difficulty: d, subtopic: "Compare roots",
    questionEn: `Solve both equations and choose the correct relation between x and y.\nI. ${eq("x", xs)}\nII. ${eq("y", ys)}`,
    questionHi: `दोनों समीकरण हल करें और x व y के बीच सही संबंध चुनें।\nI. ${eq("x", xs)}\nII. ${eq("y", ys)}`,
    correctEn: REL[rel]!.en, correctHi: REL[rel]!.hi,
    distractorsEn: wrong.map((i) => REL[i]!.en), distractorsHi: wrong.map((i) => REL[i]!.hi),
    explanationEn: `I: x = ${xs.join(", ")} (factorise: the roots add to ${xs[0]! + xs[1]!} and multiply to ${xs[0]! * xs[1]!}).\nII: y = ${ys.join(", ")}.\nCompare every x with every y: ${xs.flatMap((x) => ys.map((y) => `${x} vs ${y}`)).join("; ")} ⇒ ${REL[rel]!.en}.`,
    explanationHi: `I: x = ${xs.join(", ")} (मूलों का योग ${xs[0]! + xs[1]!}, गुणनफल ${xs[0]! * xs[1]!})।\nII: y = ${ys.join(", ")}।\nहर x की हर y से तुलना: ${xs.flatMap((x) => ys.map((y) => `${x} बनाम ${y}`)).join("; ")} ⇒ ${REL[rel]!.hi}।`,
    idealTimeSec: 50,
    meta: { xs, ys, rel },
  });
}

// ------------------------------------------------------------------ data interpretation (table rendered as SVG)
export function genDI(r: Rand, d: Diff): GenQuestion {
  const years = [2019, 2020, 2021, 2022, 2023];
  const prodA = years.map(() => ri(r, 12, 60) * 5);
  const prodB = years.map(() => ri(r, 12, 60) * 5);
  const kind = pick(r, ["total", "ratio", "avg", "pct", "diff"] as const);
  const i = ri(r, 0, 4);
  let j = ri(r, 0, 4);
  if (j === i) j = (i + 1) % 5;
  let qEn = "";
  let qHi = "";
  let ans = "";
  let wrong: string[] = [];
  let exEn = "";
  let exHi = "";
  if (kind === "total") {
    const v = prodA[i]! + prodB[i]!;
    qEn = `What is the total production of both companies in ${years[i]}?`;
    qHi = `${years[i]} में दोनों कंपनियों का कुल उत्पादन कितना है?`;
    ans = String(v);
    wrong = nearNumbers(r, v, { spread: [5, 10, 15, 20] }).map(String);
    exEn = `${prodA[i]} + ${prodB[i]} = ${v} (thousand units).`;
    exHi = `${prodA[i]} + ${prodB[i]} = ${v} (हज़ार इकाई)।`;
  } else if (kind === "ratio") {
    const g = gcd(prodA[i]!, prodB[j]!);
    qEn = `What is the ratio of Company A's production in ${years[i]} to Company B's production in ${years[j]}?`;
    qHi = `${years[i]} में कंपनी A के उत्पादन और ${years[j]} में कंपनी B के उत्पादन का अनुपात क्या है?`;
    ans = `${prodA[i]! / g} : ${prodB[j]! / g}`;
    wrong = [`${prodB[j]! / g} : ${prodA[i]! / g}`, `${prodA[i]! / g + 1} : ${prodB[j]! / g}`, `${prodA[j]! / gcd(prodA[j]!, prodB[i]!)} : ${prodB[i]! / gcd(prodA[j]!, prodB[i]!)}`, `${prodA[i]! / g} : ${prodB[j]! / g + 1}`];
    exEn = `${prodA[i]} : ${prodB[j]} = ${ans} (divide both by ${g}).`;
    exHi = `${prodA[i]} : ${prodB[j]} = ${ans} (दोनों को ${g} से भाग दें)।`;
  } else if (kind === "avg") {
    const s = prodB.reduce((a, b) => a + b, 0);
    qEn = "What is the average annual production of Company B over the five years?";
    qHi = "पाँच वर्षों में कंपनी B का औसत वार्षिक उत्पादन कितना है?";
    ans = fmt(s / 5);
    wrong = [s / 5 + 5, s / 5 - 4, s / 4, s / 5 + 2.5].map(fmt);
    exEn = `Sum = ${prodB.join(" + ")} = ${s}. Average = ${s} ÷ 5 = ${fmt(s / 5)}.`;
    exHi = `योग = ${prodB.join(" + ")} = ${s}। औसत = ${s} ÷ 5 = ${fmt(s / 5)}।`;
  } else if (kind === "pct") {
    const base = prodA[i]!;
    const other = prodB[i]!;
    const pc = ((other - base) / base) * 100;
    qEn = `Company B's production in ${years[i]} is what percent ${other >= base ? "more" : "less"} than Company A's production in the same year? (correct to 2 decimals)`;
    qHi = `${years[i]} में कंपनी B का उत्पादन उसी वर्ष कंपनी A के उत्पादन से कितने प्रतिशत ${other >= base ? "अधिक" : "कम"} है? (2 दशमलव तक)`;
    ans = `${fmt(Math.round(Math.abs(pc) * 100) / 100)}%`;
    wrong = [Math.abs(((other - base) / other) * 100), Math.abs(pc) + 5, Math.abs(pc) + 2.5, Math.abs(pc) + 10].map((x) => `${fmt(Math.round(x * 100) / 100)}%`);
    exEn = `Difference = ${Math.abs(other - base)}; on A's value ${base}: $\\frac{${Math.abs(other - base)}}{${base}} \\times 100 = ${ans.replace("%", "")}\\%$`;
    exHi = `अंतर = ${Math.abs(other - base)}; A के मान ${base} पर: $\\frac{${Math.abs(other - base)}}{${base}} \\times 100 = ${ans.replace("%", "")}\\%$`;
    if (other === base) return genDI(r, d);
  } else {
    const v = Math.abs(prodA.reduce((a, b) => a + b, 0) - prodB.reduce((a, b) => a + b, 0));
    qEn = "What is the difference between the total production of Company A and Company B over the five years?";
    qHi = "पाँच वर्षों में कंपनी A और कंपनी B के कुल उत्पादन में कितना अंतर है?";
    ans = String(v);
    wrong = nearNumbers(r, v || 5, { spread: [5, 10, 15, 25] }).map(String);
    exEn = `A total = ${prodA.reduce((a, b) => a + b, 0)}, B total = ${prodB.reduce((a, b) => a + b, 0)}; difference = ${v}.`;
    exHi = `A का योग = ${prodA.reduce((a, b) => a + b, 0)}, B का योग = ${prodB.reduce((a, b) => a + b, 0)}; अंतर = ${v}।`;
    if (v === 0) return genDI(r, d);
  }
  // table SVG
  const W = 300;
  const rowH = 24;
  const H = rowH * 6 + 4;
  const cols = [70, 115, 115];
  const xs = [2, 2 + cols[0]!, 2 + cols[0]! + cols[1]!];
  const parts: string[] = [`<rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke-width="1.2"/>`];
  for (let k = 1; k < 6; k++) parts.push(`<line x1="2" y1="${2 + k * rowH}" x2="${W - 2}" y2="${2 + k * rowH}" stroke-width="${k === 1 ? 1.6 : 0.8}"/>`);
  parts.push(`<line x1="${xs[1]}" y1="2" x2="${xs[1]}" y2="${H - 2}" stroke-width="0.8"/>`, `<line x1="${xs[2]}" y1="2" x2="${xs[2]}" y2="${H - 2}" stroke-width="0.8"/>`);
  const txt = (x: number, y: number, s: string, bold = false) => `<text x="${x}" y="${y}" font-size="13" text-anchor="middle" fill="currentColor" stroke="none"${bold ? ' font-weight="700"' : ""}>${s}</text>`;
  parts.push(txt(xs[0]! + cols[0]! / 2, 2 + rowH - 8, "Year", true), txt(xs[1]! + cols[1]! / 2, 2 + rowH - 8, "Company A", true), txt(xs[2]! + cols[2]! / 2, 2 + rowH - 8, "Company B", true));
  years.forEach((y, k) => {
    const yy = 2 + (k + 2) * rowH - 8;
    parts.push(txt(xs[0]! + cols[0]! / 2, yy, String(y)), txt(xs[1]! + cols[1]! / 2, yy, String(prodA[k])), txt(xs[2]! + cols[2]! / 2, yy, String(prodB[k])));
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="table"><g fill="none" stroke="currentColor">${parts.join("")}</g></svg>`;
  return mcq(r, {
    ...Q("data-interpretation"), difficulty: d, subtopic: "Table",
    questionEn: `The table shows the production (in thousand units) of two companies A and B over five years.\n${qEn}`,
    questionHi: `तालिका में पाँच वर्षों में दो कंपनियों A और B का उत्पादन (हज़ार इकाई में) दिखाया गया है।\n${qHi}`,
    correctEn: ans, distractorsEn: wrong,
    explanationEn: exEn, explanationHi: exHi,
    stemSvg: svg,
    idealTimeSec: 50,
    meta: { prodA, prodB, kind, i, j },
  });
}
