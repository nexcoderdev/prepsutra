// prepsutra-ai: Cloudflare Worker that writes bilingual (Hindi + English) MCQs for PrepSutra mock tests.
// Binding: AI (Workers AI). Secret: PS_KEY. Optional var: ALLOWED_ORIGINS (comma separated).
// IMPORTANT: this file intentionally contains no backslash characters, because the Cloudflare
// dashboard editor strips them when pasted. Use String.fromCharCode for special characters.

// Llama 3.3 70B checks every answer; the cheaper Llama 4 Scout writes the questions (about 2.4x fewer neurons per
// question, measured Dec 2026), so the free 10,000 neurons/day go roughly twice as far.
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const GEN_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
const NL = String.fromCharCode(10);
const DEFAULT_ORIGINS = "https://prepsutra-web.vercel.app,http://localhost:3000";
const BATCH = 5;

// ------------------------------------------------------------------ http helpers
function corsHeaders(request, env) {
  const origin = request.headers.get("origin") || "";
  const allowed = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
    .split(",")
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
  const h = {
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, x-ps-key",
    "access-control-max-age": "86400",
    vary: "origin",
  };
  if (origin && allowed.indexOf(origin) !== -1) h["access-control-allow-origin"] = origin;
  return h;
}

function json(data, status, request, env) {
  const headers = Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, corsHeaders(request, env));
  return new Response(JSON.stringify(data), { status: status || 200, headers: headers });
}

function safeEqual(a, b) {
  a = String(a || "");
  b = String(b || "");
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff = diff | (a.charCodeAt(i) ^ b.charCodeAt(i));
  return diff === 0;
}

// ------------------------------------------------------------------ text helpers
const BS = String.fromCharCode(92);
const CR = String.fromCharCode(13);
const TAB = String.fromCharCode(9);
const DQ = String.fromCharCode(34);

// LaTeX command names the model may write. Used to tell a LaTeX backslash apart from a JSON escape
// (for example frac after a backslash must not become a form feed + "rac").
const LATEX_CMDS = (
  "frac dfrac tfrac sqrt times div cdot pm mp le leq ge geq ne neq lt gt approx equiv sim simeq cong propto infty " +
  "pi theta alpha beta gamma delta Delta lambda mu sigma omega phi rho tau epsilon varepsilon eta zeta kappa xi psi chi nu " +
  "Gamma Theta Lambda Sigma Phi Omega Pi angle measuredangle triangle circ degree text textbf textrm mathrm mathbf left right " +
  "big Big bigl bigr overline underline hat bar vec widehat overrightarrow sum prod int lim log ln sin cos tan cot sec csc cosec " +
  "binom choose over cdots ldots dots quad qquad because therefore rightarrow leftarrow Rightarrow Leftrightarrow leftrightarrow " +
  "implies iff to perp parallel square boxed displaystyle begin end array matrix pmatrix cases mid nmid notin in subset subseteq " +
  "cup cap emptyset forall exists neg not land lor prime ast star bullet odot percent"
).split(" ");

function isLatexCmd(word) {
  return LATEX_CMDS.indexOf(word) !== -1;
}

function isLetter(c) {
  return (c >= "a" && c <= "z") || (c >= "A" && c <= "Z");
}

function letterRun(t, i) {
  let j = i;
  while (j < t.length && isLetter(t.charAt(j))) j++;
  return t.slice(i, j);
}

function isHex4(t, i) {
  const h = t.slice(i, i + 4);
  if (h.length !== 4) return false;
  for (let k = 0; k < 4; k++) if ("0123456789abcdefABCDEF".indexOf(h.charAt(k)) === -1) return false;
  return true;
}

// Make raw model text safe for JSON.parse: a backslash that starts a LaTeX command, or that is not a
// valid JSON escape, is doubled so it survives as a literal backslash.
function fixJsonEscapes(t) {
  let out = "";
  for (let i = 0; i < t.length; i++) {
    const c = t.charAt(i);
    if (c !== BS) {
      out += c;
      continue;
    }
    const n = t.charAt(i + 1);
    if (n === BS) {
      out += BS + BS;
      i++;
      continue;
    }
    const word = letterRun(t, i + 1);
    if (word.length >= 2 && isLatexCmd(word)) {
      out += BS + BS;
      continue;
    }
    if (n === "u" && isHex4(t, i + 2)) {
      out += BS;
      continue;
    }
    if (n && (DQ + "/bfnrt").indexOf(n) !== -1) {
      out += BS;
      continue;
    }
    out += BS + BS;
  }
  return out;
}

// When JSON escapes already ate a LaTeX backslash (form feed + "rac", tab + "imes"), put the command back.
const CONTROL_LETTER = [
  [String.fromCharCode(8), "b"],
  [TAB, "t"],
  [String.fromCharCode(12), "f"],
  [CR, "r"],
];
const NL_CMDS = ["neq", "notin", "nmid", "neg"];

function repairLatex(s) {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    let fixed = false;
    for (let k = 0; k < CONTROL_LETTER.length; k++) {
      if (c === CONTROL_LETTER[k][0]) {
        const word = CONTROL_LETTER[k][1] + letterRun(s, i + 1);
        if (word.length >= 2 && isLatexCmd(word)) {
          out += BS + CONTROL_LETTER[k][1];
          fixed = true;
        }
      }
    }
    if (!fixed && c === NL) {
      const word = "n" + letterRun(s, i + 1);
      if (NL_CMDS.indexOf(word) !== -1) {
        out += BS + "n";
        fixed = true;
      }
    }
    if (!fixed) out += c;
  }
  return out;
}

// Literal two-character sequences the model sometimes leaves in text: backslash-n (newline) and backslash-quote.
function unescapeLiterals(s) {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === BS) {
      const n = s.charAt(i + 1);
      if (n === "n") {
        const word = letterRun(s, i + 1);
        if (!isLatexCmd(word)) {
          out += NL;
          i++;
          continue;
        }
      }
      if (n === DQ) {
        out += DQ;
        i++;
        continue;
      }
      if (n === "" || n === " " || n === NL) {
        // a stray trailing backslash
        continue;
      }
    }
    out += c;
  }
  return out;
}

// Normalise text but KEEP line breaks (syllogism statements, data rows, series).
function clean(v, max) {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string") return "";
  let t = unescapeLiterals(repairLatex(v));
  t = t.split(CR + NL).join(NL).split(CR).join(NL).split(TAB).join(" ");
  const lines = t.split(NL).map(function (line) {
    return line.split(" ").filter(function (w) { return w.length > 0; }).join(" ");
  });
  const kept = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === "" && (kept.length === 0 || kept[kept.length - 1] === "")) continue;
    kept.push(lines[i]);
  }
  while (kept.length && kept[kept.length - 1] === "") kept.pop();
  return kept.join(NL).slice(0, max || 2000).trim();
}

function oneLine(v, max) {
  return clean(v, max).split(NL).join(" ");
}

// ------------------------------------------------------------------ quality rules (mirrored in packages/db/src/mock/validate.ts)
const FIGURE_PHRASES = [
  "given figure", "following figure", "figure below", "figure given", "figure shown", "above figure", "adjoining figure",
  "accompanying figure", "the figure", "question figure", "answer figure", "figure (", "fig.", "given diagram", "following diagram",
  "diagram below", "diagram given", "diagram shown", "above diagram", "the diagram", "given image", "following image", "image below",
  "mirror image", "front of a mirror", "front of the mirror", "in the mirror", "water image", "given picture", "following picture", "picture below", "given graph", "following graph", "graph below",
  "given chart", "following chart", "chart below", "pie chart", "pie-chart", "bar graph", "bar-graph", "line graph", "shown below",
  "shown above", "shown in the", "embedded figure", "image shown", "image given", "paper is folded", "folded paper", "dice shown", "cube shown",
  "दी गई आकृति", "दिए गए चित्र", "दी गई चित्र", "दिए गए आरेख", "दिया गया आरेख", "निम्न आकृति", "निम्नलिखित आकृति", "नीचे दी गई आकृति",
  "नीचे दिए गए चित्र", "आकृति में", "चित्र में", "आरेख में", "दर्पण के सामने", "दर्पण प्रतिबिंब", "दर्पण छवि", "जल प्रतिबिंब", "जल-प्रतिबिंब", "प्रश्न आकृति", "उत्तर आकृति",
];
const TABLE_PHRASES = ["given table", "following table", "table below", "table given", "data below", "following data", "दी गई तालिका", "निम्न तालिका", "निम्नलिखित तालिका", "नीचे दी गई तालिका"];

function hasWord(lower, word) {
  let from = 0;
  for (;;) {
    const i = lower.indexOf(word, from);
    if (i === -1) return false;
    const before = i === 0 ? " " : lower.charAt(i - 1);
    const after = lower.charAt(i + word.length) || " ";
    if (!isLetter(before) && !isLetter(after)) return true;
    from = i + 1;
  }
}

function figureIssue(text) {
  const lower = String(text || "").toLowerCase();
  for (let i = 0; i < FIGURE_PHRASES.length; i++) if (lower.indexOf(FIGURE_PHRASES[i]) !== -1) return "needs a figure: " + FIGURE_PHRASES[i];
  if ((hasWord(lower, "figure") || hasWord(lower, "figures")) && lower.indexOf("figure out") === -1) return "needs a figure";
  if (hasWord(lower, "diagram") && lower.indexOf("venn diagram") === -1) return "needs a diagram";
  const dataLines = lower.split(NL).filter(function (l) { return l.trim().length > 0; }).length;
  for (let i = 0; i < TABLE_PHRASES.length; i++) if (lower.indexOf(TABLE_PHRASES[i]) !== -1 && dataLines < 3) return "refers to a table that is not included";
  return "";
}

const STOP_END = ["the", "a", "an", "of", "and", "or", "with", "by", "from", "that", "which", "if", "says", "said"];
const LABEL_END = ["conclusion", "conclusions", "statement", "statements", "assumption", "assumptions", "argument", "arguments", "courses of action", "information", "data", "given", "says", "said", "follows", "following", "निष्कर्ष", "कथन", "तर्क", "पूर्वधारणा", "कहता है", "कहती है", "कहा"];

function countOf(s, ch) {
  let n = 0;
  for (let i = 0; i < s.length; i++) if (s.charAt(i) === ch) n++;
  return n;
}

function truncationIssue(text, lang) {
  const t = String(text || "").trim();
  if (t.length < (lang === "hi" ? 6 : 10)) return "too short";
  const last = t.charAt(t.length - 1);
  if (last === "," || last === ";" || last === BS || last === "(" || last === "-") return "ends mid-sentence";
  const lower = t.toLowerCase();
  if (last === ":") {
    const head = lower.slice(0, -1).trim();
    for (let i = 0; i < LABEL_END.length; i++) if (head.slice(-LABEL_END[i].length) === LABEL_END[i]) return "ends at a label with nothing after it";
  }
  const words = lower.split(NL).join(" ").split(" ").filter(Boolean);
  const lastWord = (words[words.length - 1] || "").split(".").join("").split(",").join("");
  if (lang !== "hi" && isLetter(last) && STOP_END.indexOf(lastWord) !== -1) return "ends mid-sentence";
  if (countOf(t, DQ) % 2 === 1) return "unbalanced quote";
  if (countOf(t, String.fromCharCode(8220)) !== countOf(t, String.fromCharCode(8221))) return "unbalanced quote";
  if (countOf(t, "(") > countOf(t, ")")) return "unbalanced bracket";
  if (countOf(t, "$") % 2 === 1) return "unbalanced math";
  if (lower.indexOf("conclusion") !== -1 && lower.indexOf("ii") === -1 && lower.indexOf("conclusions") !== -1) return "conclusions missing";
  return "";
}

const WH = ["what", "which", "who", "whom", "whose", "when", "where", "why", "how", "find"];

// A wh-question that simply lost its question mark gets it back; real truncation is rejected elsewhere.
function ensureQuestionMark(t) {
  const lower = t.toLowerCase();
  const first = lower.split(" ")[0];
  const last = t.charAt(t.length - 1);
  if (first !== "find" && WH.indexOf(first) !== -1 && (isLetter(last) || (last >= "0" && last <= "9"))) return t + "?";
  return t;
}

function qualityIssue(q) {
  const f = figureIssue(q.questionEn + NL + q.questionHi) || figureIssue(q.optionsEn.join(NL));
  if (f) return f;
  const tEn = truncationIssue(q.questionEn, "en");
  if (tEn) return "questionEn " + tEn;
  const tHi = truncationIssue(q.questionHi, "hi");
  if (tHi) return "questionHi " + tHi;
  const allOpts = q.optionsEn.concat(q.optionsHi);
  for (let i = 0; i < allOpts.length; i++) if (countOf(allOpts[i], "$") % 2 === 1) return "unbalanced math in option";
  if (countOf(q.explanationEn, "$") % 2 === 1) return "unbalanced math in explanation";
  return "";
}

function stripLabel(s) {
  // Removes "A) ", "(b) ", "1. ", "C: " prefixes without using regular expressions.
  let t = s.trim();
  const labels = ["A", "B", "C", "D", "a", "b", "c", "d", "1", "2", "3", "4"];
  if (t.length > 3 && t.charAt(0) === "(" && labels.indexOf(t.charAt(1)) !== -1 && t.charAt(2) === ")" && t.charAt(3) === " ") return t.slice(4).trim();
  if (t.length > 2 && labels.indexOf(t.charAt(0)) !== -1 && ").:".indexOf(t.charAt(1)) !== -1 && t.charAt(2) === " ") return t.slice(3).trim();
  return t;
}

function answerIndexOf(v) {
  if (typeof v === "string") {
    const t = v.trim().toUpperCase().split("(").join("").split(")").join("").split(".").join("");
    if (t.length === 1 && "ABCD".indexOf(t) !== -1) return "ABCD".indexOf(t);
    if (t.length === 1 && "0123".indexOf(t) !== -1) return Number(t);
    return -1;
  }
  if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3) return v;
  return -1;
}

function difficultyOf(v) {
  const s = String(v || "").toUpperCase();
  if (s.indexOf("E") === 0) return "EASY";
  if (s.indexOf("H") === 0) return "HARD";
  return "MEDIUM";
}

// Pull the first JSON object/array out of a model reply (handles code fences and chatter).
function extractJson(text) {
  if (text && typeof text === "object") return text;
  if (typeof text !== "string") return null;
  let t = text;
  const fence = String.fromCharCode(96, 96, 96);
  if (t.indexOf(fence) !== -1) {
    const parts = t.split(fence);
    if (parts.length >= 3) t = parts[1];
    if (t.indexOf("json") === 0) t = t.slice(4);
  }
  const starts = [t.indexOf("{"), t.indexOf("[")].filter(function (i) { return i !== -1; });
  if (starts.length === 0) return null;
  const start = Math.min.apply(null, starts);
  const open = t.charAt(start);
  const close = open === "{" ? "}" : "]";
  for (let end = t.lastIndexOf(close); end > start; end = t.lastIndexOf(close, end - 1)) {
    const slice = t.slice(start, end + 1);
    try {
      return JSON.parse(fixJsonEscapes(slice));
    } catch (e) {
      try {
        return JSON.parse(slice);
      } catch (e2) {
        // keep shrinking
      }
    }
  }
  return salvageArray(t);
}

// A reply cut off by max_tokens: keep every complete object of the first array (usually "questions").
function salvageArray(t) {
  const arr = t.indexOf("[");
  if (arr === -1) return null;
  for (let end = t.lastIndexOf("}"); end > arr; end = t.lastIndexOf("}", end - 1)) {
    const body = t.slice(arr, end + 1) + "]";
    try {
      const v = JSON.parse(fixJsonEscapes(body));
      if (Array.isArray(v) && v.length > 0) return v;
    } catch (e) {
      // keep shrinking
    }
  }
  return null;
}

function listFrom(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === "object") {
    const keys = ["questions", "data", "items", "mcqs", "answers", "topics", "result"];
    for (let i = 0; i < keys.length; i++) if (Array.isArray(v[keys[i]])) return v[keys[i]];
  }
  return [];
}

// ------------------------------------------------------------------ validation
function validateQuestion(o) {
  if (!o || typeof o !== "object") return { ok: false, reason: "not an object" };
  const questionEn = ensureQuestionMark(clean(o.questionEn || o.question, 2000));
  const questionHi = clean(o.questionHi, 2000);
  if (questionEn.length < 5) return { ok: false, reason: "questionEn missing" };
  if (questionHi.length < 3) return { ok: false, reason: "questionHi missing" };
  const oe = Array.isArray(o.optionsEn) ? o.optionsEn.map(function (x) { return stripLabel(oneLine(x, 400)); }) : [];
  const oh = Array.isArray(o.optionsHi) ? o.optionsHi.map(function (x) { return stripLabel(oneLine(x, 400)); }) : [];
  if (oe.length !== 4 || oh.length !== 4) return { ok: false, reason: "need 4 options in both languages" };
  if (oe.some(function (x) { return !x; }) || oh.some(function (x) { return !x; })) return { ok: false, reason: "empty option" };
  const lower = oe.map(function (x) { return x.toLowerCase(); });
  if (lower.some(function (x, i) { return lower.indexOf(x) !== i; })) return { ok: false, reason: "duplicate options" };
  const answerIndex = answerIndexOf(o.answerIndex !== undefined ? o.answerIndex : o.answer);
  if (answerIndex < 0) return { ok: false, reason: "answerIndex must be 0-3" };
  const explanationEn = clean(o.explanationEn || o.explanation, 3000);
  const explanationHi = clean(o.explanationHi, 3000);
  if (!explanationEn && !explanationHi) return { ok: false, reason: "explanation missing" };
  function four(a) {
    const src = Array.isArray(a) ? a : [];
    const out = [0, 1, 2, 3].map(function (i) { return clean(src[i], 600); });
    out[answerIndex] = "";
    return out;
  }
  const issue = qualityIssue({ questionEn: questionEn, questionHi: questionHi, optionsEn: oe, optionsHi: oh, explanationEn: explanationEn });
  if (issue) return { ok: false, reason: issue };
  const ideal = Number(o.idealTimeSec);
  return {
    ok: true,
    q: {
      questionEn: questionEn,
      questionHi: questionHi,
      optionsEn: oe,
      optionsHi: oh,
      answerIndex: answerIndex,
      explanationEn: explanationEn || explanationHi,
      explanationHi: explanationHi || explanationEn,
      conceptEn: clean(o.conceptEn, 2000),
      conceptHi: clean(o.conceptHi, 2000),
      shortcutEn: clean(o.shortcutEn || o.trickEn, 2000),
      shortcutHi: clean(o.shortcutHi || o.trickHi, 2000),
      wrongReasonsEn: four(o.wrongReasonsEn),
      wrongReasonsHi: four(o.wrongReasonsHi),
      difficulty: difficultyOf(o.difficulty),
      subtopic: oneLine(o.subtopic, 120),
      idealTimeSec: Number.isFinite(ideal) && ideal >= 10 && ideal <= 600 ? Math.round(ideal) : null,
    },
  };
}

function validateAll(raw) {
  const list = listFrom(raw);
  const valid = [];
  const seen = {};
  let dropped = 0;
  const reasons = [];
  for (let i = 0; i < list.length; i++) {
    const r = validateQuestion(list[i]);
    if (!r.ok) {
      dropped++;
      reasons.push(r.reason);
      continue;
    }
    const key = r.q.questionEn.toLowerCase();
    if (seen[key]) {
      dropped++;
      continue;
    }
    seen[key] = true;
    valid.push(r.q);
  }
  return { valid: valid, dropped: dropped, reasons: reasons };
}

// Shuffle options so the model's positional bias (answer often "A") does not leak into mocks.
function shuffleOptions(q) {
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  function pick(a) { return order.map(function (i) { return a[i]; }); }
  return Object.assign({}, q, {
    optionsEn: pick(q.optionsEn),
    optionsHi: pick(q.optionsHi),
    wrongReasonsEn: pick(q.wrongReasonsEn),
    wrongReasonsHi: pick(q.wrongReasonsHi),
    answerIndex: order.indexOf(q.answerIndex),
  });
}

// ------------------------------------------------------------------ model calls
// Workers AI price for llama-3.3-70b-instruct-fp8-fast, in neurons per million tokens (free tier: 10,000 neurons/day).
// [input, output] neurons per million tokens (Cloudflare price list; 1,000 neurons = $0.011).
const RATES = {
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast": [26668, 204805],
  "@cf/qwen/qwen3-30b-a3b-fp8": [4625, 30475],
  "@cf/meta/llama-4-scout-17b-16e-instruct": [24545, 77273],
  "@cf/mistralai/mistral-small-3.1-24b-instruct": [31876, 50488],
};

function addUsage(env, u, model) {
  if (!env.__usage) env.__usage = { promptTokens: 0, completionTokens: 0, calls: 0, neurons: 0 };
  env.__usage.calls++;
  if (u && typeof u === "object") {
    const pt = Number(u.prompt_tokens) || 0;
    const ct = Number(u.completion_tokens) || 0;
    const rate = RATES[model] || RATES[MODEL];
    env.__usage.promptTokens += pt;
    env.__usage.completionTokens += ct;
    env.__usage.neurons = (env.__usage.neurons || 0) + (pt * rate[0] + ct * rate[1]) / 1000000;
  }
}

function usageReport(env) {
  const u = env.__usage || { promptTokens: 0, completionTokens: 0, calls: 0 };
  const neurons = Math.round(u.neurons || 0);
  return { calls: u.calls, promptTokens: u.promptTokens, completionTokens: u.completionTokens, neurons: neurons, measured: u.promptTokens + u.completionTokens > 0 };
}
// Generation model: MODEL by default; GEN_MODEL (var) or an allow-listed body.model can switch it for testing.
const ALT_MODELS = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/mistralai/mistral-small-3.1-24b-instruct"];
function genModelFor(env) {
  const m = env.__model || env.GEN_MODEL;
  return ALT_MODELS.indexOf(m) !== -1 ? m : GEN_MODEL;
}

async function runModel(env, messages, maxTokens, schema, model) {
  model = model || MODEL;
  const base = { messages: messages, max_tokens: maxTokens, temperature: 0.4 };
  if (schema && env.USE_JSON_MODE === "1") {
    try {
      const r = await env.AI.run(model, Object.assign({}, base, { response_format: { type: "json_schema", json_schema: schema } }));
      const parsed = extractJson(r && r.response !== undefined ? r.response : r);
      if (parsed) return parsed;
    } catch (e) {
      // JSON mode not available for this request; fall through to plain mode.
    }
  }
  const r2 = await env.AI.run(model, base);
  addUsage(env, r2 && r2.usage, model);
  if (env.__dbg) env.__dbg.push(r2 && r2.response !== undefined ? r2.response : r2);
  return extractJson(r2 && r2.response !== undefined ? r2.response : r2);
}

const QUESTION_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          questionEn: { type: "string" },
          questionHi: { type: "string" },
          optionsEn: { type: "array", items: { type: "string" } },
          optionsHi: { type: "array", items: { type: "string" } },
          answerIndex: { type: "integer" },
          explanationEn: { type: "string" },
          explanationHi: { type: "string" },
          conceptEn: { type: "string" },
          conceptHi: { type: "string" },
          shortcutEn: { type: "string" },
          shortcutHi: { type: "string" },
          wrongReasonsEn: { type: "array", items: { type: "string" } },
          wrongReasonsHi: { type: "array", items: { type: "string" } },
          difficulty: { type: "string" },
          subtopic: { type: "string" },
          idealTimeSec: { type: "integer" },
        },
        required: ["questionEn", "questionHi", "optionsEn", "optionsHi", "answerIndex", "explanationEn", "explanationHi"],
      },
    },
  },
  required: ["questions"],
};

// LaTeX only where there is real math; verbal reasoning, GK and languages stay plain text.
const MATH_WORDS = ["quant", "math", "arith", "numer", "physics", "chemistry", "science", "data", "series", "mensuration", "algebra", "geometry", "trigonometry", "statistics", "percentage", "ratio", "interest", "profit", "time", "speed", "average", "simplification", "number", "mixture", "partnership", "probability"];
function isMathy(p) {
  const t = (p.subject + " " + p.topic).toLowerCase();
  if (t.indexOf("syllogism") !== -1 || t.indexOf("coding") !== -1 || t.indexOf("blood") !== -1 || t.indexOf("direction") !== -1) return false;
  for (let i = 0; i < MATH_WORDS.length; i++) if (t.indexOf(MATH_WORDS[i]) !== -1) return true;
  return false;
}

function generationPrompt(p, n) {
  const style = p.pyqStyle
    ? "Match the style, wording and difficulty of previous-year papers of this exam, but write ORIGINAL questions. Never copy a real paper and never claim a question appeared in a real exam."
    : "Write ORIGINAL practice questions.";
  const diff = p.difficulty && p.difficulty !== "MIXED" ? "All questions must be " + p.difficulty + " difficulty." : "Mix difficulty: about 30% EASY, 50% MEDIUM, 20% HARD.";
  return [
    "Exam: " + p.exam,
    "Subject: " + p.subject,
    "Topic: " + p.topic + (p.topicHi ? " (" + p.topicHi + ")" : ""),
    "Write exactly " + n + " multiple-choice questions.",
    style,
    diff,
    "Rules:",
    "- Each question has exactly 4 options and exactly one correct answer. answerIndex is 0, 1, 2 or 3.",
    "- questionHi and optionsHi are natural exam-style Hindi in Devanagari script; keep numbers, symbols and proper nouns identical in both languages. For a Hindi-language topic, the English fields translate or explain the Hindi.",
    "- Facts must be accurate and not time-sensitive unless the topic is current affairs. If unsure of a fact, choose a different question.",
    "- explanationEn/Hi: step-by-step solution. conceptEn/Hi: the underlying rule or fact. shortcutEn/Hi: a quick trick, or an empty string if none.",
    "- wrongReasonsEn/Hi: 4 strings, one per option in order: why that option is wrong, and an empty string for the correct option.",
    "- Use Indian context: rupees (Rs or the rupee sign), Indian names and places. Never use dollars.",
    "- For any calculation, first solve it yourself; the numbers must give an EXACT answer that equals one option. Never write approximately or approx; if the answer is not exact, change the numbers.",
    "- The explanation must end at exactly the value of the option at answerIndex.",
    "- difficulty is EASY, MEDIUM or HARD. idealTimeSec is a realistic time in seconds for a prepared candidate.",
    "- Every question must be fully self-contained TEXT. NEVER write a question that needs a figure, picture, image, diagram, graph, chart, table image, map, dice/cube drawing, paper folding, embedded figure, or mirror/water image. Never say given figure, figure below, shown below or following diagram. If the topic is usually asked with figures, write a text-only version instead (for example describe the shape in words) or a different question from the same topic.",
    "- Write the COMPLETE question. Every statement, conclusion, data row, series and speaker's words must be written out in full; never stop mid-sentence and never end the stem with a comma.",
    "- Multi-line content (syllogism statements and conclusions, data rows, number series, coded words) goes on separate lines: put the two characters " + BS + "n between lines inside the JSON string. Example: " + DQ + "Statements:" + BS + "nI. All pens are books." + BS + "nII. Some books are red." + BS + "nConclusions:" + BS + "nI. Some pens are red." + BS + "nII. All books are pens." + DQ,
    "- " + (isMathy(p) ? mathRules() : "Do not use LaTeX or dollar signs anywhere; write plain text."),
    'Reply with JSON only, shaped as {"questions": [ ... ]}.',
  ].join(NL);
}

// Built with BS (the backslash character) so this file itself contains no backslash.
function mathRules() {
  const cmd = function (name) { return BS + name; };
  const twice = function (name) { return BS + BS + name; };
  return [
    "Write all mathematics in LaTeX between single dollar signs, in questions, options, explanations, concepts and shortcuts: fractions $" + cmd("frac") + "{3}{4}$, powers $x^{2}$, roots $" + cmd("sqrt") + "{144}$, ratios $3:5$, multiplication $12 " + cmd("times") + " 5$, angles $45^" + cmd("circ") + "$, $" + cmd("pi") + " r^{2}$.",
    "Plain numbers, money (Rs 500) and percentages (20%) need no dollar signs. Never use a dollar sign for money.",
    "Keep Hindi and English words OUTSIDE the dollar signs; only symbols and numbers go inside.",
    "Inside the JSON strings every LaTeX backslash must be written twice, for example " + DQ + "$" + twice("frac") + "{1}{2}$" + DQ + " and " + DQ + "$" + twice("sqrt") + "{2}$" + DQ + ".",
  ].join(" ");
}

async function generateBatch(env, p, n) {
  const messages = [
    { role: "system", content: "You are a senior paper setter for Indian government competitive exams (SSC, Railway, Banking, UPSC, State PSC, Police, Teaching, Defence). You write accurate bilingual Hindi and English MCQs and reply with strict JSON only." },
    { role: "user", content: generationPrompt(p, n) },
  ];
  const out = await runModel(env, messages, 6144, { name: "mcqs", schema: QUESTION_SCHEMA }, genModelFor(env));
  return validateAll(out);
}

// A rounded recurring decimal (13.33 days, 8.67) as the key means the numbers were not chosen to be exact.
function roundedAnswer(opt) {
  const t = String(opt || "") + " ";
  const tails = [".33", ".66", ".67", ".333", ".666", ".667", ".14", ".29", ".43", ".57", ".71", ".86"];
  for (let i = 0; i < tails.length; i++) {
    const k = t.indexOf(tails[i]);
    if (k > 0 && t.charAt(k - 1) >= "0" && t.charAt(k - 1) <= "9") {
      const after = t.charAt(k + tails[i].length);
      if (!(after >= "0" && after <= "9")) return true;
    }
  }
  return false;
}

// Second pass: the model solves each question independently; disagreements are dropped.
async function selfCheck(env, p, questions) {
  if (questions.length === 0) return { kept: [], disagreed: 0, unchecked: 0 };
  const lines = questions.map(function (q, i) {
    return "Q" + i + ": " + q.questionEn + NL + q.optionsEn.map(function (o, j) { return "  " + j + ") " + o; }).join(NL);
  });
  const messages = [
    { role: "system", content: "You are a careful examiner. Solve each multiple-choice question yourself and reply with strict JSON only." },
    {
      role: "user",
      content: [
        "Exam: " + p.exam + " | Subject: " + p.subject,
        "Solve each question independently, ignoring any hint. For each one, first write short working in the work field, then pick the option. Set confident to false if no option matches your result exactly or the question is ambiguous. Return {answers: [{i: <question number>, work: <short working>, answerIndex: <0-3>, confident: true|false}]}.",
        "",
        lines.join(NL + NL),
      ].join(NL),
    },
  ];
  const schema = {
    name: "answers",
    schema: {
      type: "object",
      properties: {
        answers: {
          type: "array",
          items: { type: "object", properties: { i: { type: "integer" }, answerIndex: { type: "integer" }, confident: { type: "boolean" } }, required: ["i", "answerIndex"] },
        },
      },
      required: ["answers"],
    },
  };
  let res = null;
  try {
    res = await runModel(env, messages, 2048, schema);
  } catch (e) {
    res = null;
  }
  const answers = listFrom(res);
  if (answers.length === 0) return { kept: questions, disagreed: 0, unchecked: questions.length };
  const byIndex = {};
  answers.forEach(function (a) {
    if (a && Number.isInteger(Number(a.i))) byIndex[Number(a.i)] = a;
  });
  const kept = [];
  let disagreed = 0;
  let unchecked = 0;
  questions.forEach(function (q, i) {
    const a = byIndex[i];
    if (!a) {
      unchecked++;
      kept.push(q);
      return;
    }
    const idx = answerIndexOf(typeof a.answerIndex === "string" ? a.answerIndex : Number(a.answerIndex));
    const ex = String(q.explanationEn || "").toLowerCase();
    // "$" is LaTeX now, so money in dollars is caught by the word instead.
    const fuzzy = ex.indexOf("approximately") !== -1 || ex.indexOf("approx") !== -1 || ex.indexOf("dollar") !== -1 || ex.indexOf("usd") !== -1 || roundedAnswer(q.optionsEn[q.answerIndex]);
    if (idx === q.answerIndex && a.confident === true && !fuzzy) kept.push(q);
    else disagreed++;
  });
  return { kept: kept, disagreed: disagreed, unchecked: unchecked };
}

async function handleGenerate(body, env) {
  env.__usage = { promptTokens: 0, completionTokens: 0, calls: 0 };
  if (typeof body.model === "string") env.__model = body.model;
  if (body.debug === true) env.__dbg = [];
  const p = {
    exam: clean(body.exam, 120) || "Indian competitive exam",
    subject: clean(body.subject, 120),
    topic: clean(body.topic, 200),
    topicHi: clean(body.topicHi, 200),
    difficulty: ["EASY", "MEDIUM", "HARD", "MIXED"].indexOf(String(body.difficulty || "MIXED").toUpperCase()) !== -1 ? String(body.difficulty || "MIXED").toUpperCase() : "MIXED",
    pyqStyle: body.pyqStyle !== false,
  };
  if (!p.subject || !p.topic) return { status: 400, data: { ok: false, error: "subject and topic are required" } };
  const count = Math.max(1, Math.min(10, Math.round(Number(body.count) || 5)));
  const sizes = [];
  for (let left = count; left > 0; left -= BATCH) sizes.push(Math.min(BATCH, left));
  const batches = await Promise.all(
    sizes.map(function (n) {
      return generateBatch(env, p, n).catch(function (e) {
        return { valid: [], dropped: n, error: String(e && e.message ? e.message : e) };
      });
    }),
  );
  let valid = [];
  let dropped = 0;
  let reasons = [];
  batches.forEach(function (b) {
    valid = valid.concat(b.valid);
    dropped += b.dropped;
    reasons = reasons.concat(b.reasons || (b.error ? ["error: " + b.error] : []));
  });
  const failed = batches.filter(function (b) { return b.error; });
  if (valid.length === 0 && failed.length === batches.length) {
    const msg = failed[0].error;
    const limited = msg.indexOf("4006") !== -1 || msg.toLowerCase().indexOf("neurons") !== -1;
    return { status: limited ? 429 : 502, data: { ok: false, error: msg.slice(0, 300), limited: limited, usage: usageReport(env) } };
  }
  const checked = await selfCheck(env, p, valid);
  const questions = checked.kept.slice(0, count).map(shuffleOptions);
  return {
    status: 200,
    data: {
      ok: true,
      model: genModelFor(env),
      checkModel: MODEL,
      questions: questions,
      dropped: dropped + checked.disagreed,
      disagreed: checked.disagreed,
      unchecked: checked.unchecked,
      reasons: reasons.slice(0, 20),
      usage: usageReport(env),
      debug: env.__dbg,
    },
  };
}

async function handleTopics(body, env) {
  env.__usage = { promptTokens: 0, completionTokens: 0, calls: 0 };
  const titles = Array.isArray(body.titles) ? body.titles.map(function (t) { return clean(t, 300); }).filter(Boolean).slice(0, 40) : [];
  if (titles.length === 0) return { status: 400, data: { ok: false, error: "titles[] required" } };
  const exams = Array.isArray(body.exams) ? body.exams.slice(0, 60) : [];
  const catalogue = body.catalogue && typeof body.catalogue === "object" ? body.catalogue : {};
  const catLines = Object.keys(catalogue).map(function (s) {
    return s + ": " + (Array.isArray(catalogue[s]) ? catalogue[s].join(", ") : "");
  });
  const examLines = exams.map(function (e) { return (e && e.slug ? e.slug : "") + " = " + (e && e.name ? e.name : ""); });
  const messages = [
    { role: "system", content: "You map YouTube lesson titles from Indian exam-prep channels to syllabus topics. Reply with strict JSON only." },
    {
      role: "user",
      content: [
        "For each video title decide whether it teaches or quizzes a specific exam topic.",
        "Use ONLY these subject and topic keys:",
        catLines.join(NL),
        "",
        "Exam slugs (pick the best one or null):",
        examLines.join(NL),
        "",
        "Titles:",
        titles.map(function (t, i) { return i + ". " + t; }).join(NL),
        "",
        "Return {topics: [{index, relevant, examSlug, subject, topic, focus, focusHi}]} with one item per title.",
        "focus is a short English name of the exact topic taught (for example: Indian Rivers, Profit and Loss, Fundamental Rights); focusHi is the same in Hindi.",
        "Set relevant=false for motivation, results, admissions, announcements, live doubt sessions without a topic, or anything not covered by the keys.",
      ].join(NL),
    },
  ];
  const schema = {
    name: "topics",
    schema: {
      type: "object",
      properties: {
        topics: {
          type: "array",
          items: {
            type: "object",
            properties: {
              index: { type: "integer" },
              relevant: { type: "boolean" },
              examSlug: { type: "string" },
              subject: { type: "string" },
              topic: { type: "string" },
              focus: { type: "string" },
              focusHi: { type: "string" },
            },
            required: ["index", "relevant", "subject", "topic"],
          },
        },
      },
      required: ["topics"],
    },
  };
  const out = await runModel(env, messages, 3000, schema);
  const list = listFrom(out);
  const examSlugs = exams.map(function (e) { return e && e.slug; });
  const topics = [];
  list.forEach(function (t) {
    if (!t || typeof t !== "object") return;
    const index = Number(t.index);
    if (!Number.isInteger(index) || index < 0 || index >= titles.length) return;
    const subject = clean(t.subject, 40);
    const topic = clean(t.topic, 60);
    const known = Array.isArray(catalogue[subject]) && catalogue[subject].indexOf(topic) !== -1;
    if (t.relevant === false || !known) return;
    topics.push({
      index: index,
      title: titles[index],
      relevant: true,
      examSlug: examSlugs.indexOf(t.examSlug) !== -1 ? t.examSlug : null,
      subject: subject,
      topic: topic,
      focus: clean(t.focus, 120),
      focusHi: clean(t.focusHi, 120),
    });
  });
  return { status: 200, data: { ok: true, model: MODEL, topics: topics, usage: usageReport(env) } };
}

// ------------------------------------------------------------------ entry
export default {
  // Pure helpers exposed for unit tests only.
  _test: { fixJsonEscapes: fixJsonEscapes, clean: clean, repairLatex: repairLatex, figureIssue: figureIssue, truncationIssue: truncationIssue, extractJson: extractJson },
  async fetch(request, baseEnv) {
    // Per-request view of env so usage counters and debug output never leak between requests.
    const env = Object.create(baseEnv || {});
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return json({ ok: true, service: "prepsutra-ai", model: MODEL, ai: Boolean(env.AI), key: Boolean(env.PS_KEY) }, 200, request, env);
    }
    if (request.method !== "POST") return json({ ok: false, error: "method not allowed" }, 405, request, env);
    if (!env.PS_KEY) return json({ ok: false, error: "PS_KEY secret is not set on the worker" }, 503, request, env);
    if (!safeEqual(request.headers.get("x-ps-key"), env.PS_KEY)) return json({ ok: false, error: "unauthorized" }, 401, request, env);
    if (!env.AI) return json({ ok: false, error: "AI binding is missing (add a Workers AI binding named AI)" }, 503, request, env);
    let body = {};
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: "invalid JSON body" }, 400, request, env);
    }
    try {
      let r;
      if (url.pathname === "/generate") r = await handleGenerate(body || {}, env);
      else if (url.pathname === "/topics") r = await handleTopics(body || {}, env);
      else return json({ ok: false, error: "not found" }, 404, request, env);
      return json(r.data, r.status, request, env);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message ? e.message : e).slice(0, 300) }, 500, request, env);
    }
  },
};
