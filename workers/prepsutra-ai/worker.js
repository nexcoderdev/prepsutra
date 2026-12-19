// prepsutra-ai: Cloudflare Worker that writes bilingual (Hindi + English) MCQs for PrepSutra mock tests.
// Binding: AI (Workers AI). Secret: PS_KEY. Optional var: ALLOWED_ORIGINS (comma separated).
// IMPORTANT: this file intentionally contains no backslash characters, because the Cloudflare
// dashboard editor strips them when pasted. Use String.fromCharCode for special characters.

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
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
function clean(v, max) {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string") return "";
  return v.split(NL).join(" ").split(String.fromCharCode(13)).join(" ").split(String.fromCharCode(9)).join(" ").trim().slice(0, max || 2000);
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
    try {
      return JSON.parse(t.slice(start, end + 1));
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
  const questionEn = clean(o.questionEn || o.question, 2000);
  const questionHi = clean(o.questionHi, 2000);
  if (questionEn.length < 5) return { ok: false, reason: "questionEn missing" };
  if (questionHi.length < 3) return { ok: false, reason: "questionHi missing" };
  const oe = Array.isArray(o.optionsEn) ? o.optionsEn.map(function (x) { return stripLabel(clean(x, 400)); }) : [];
  const oh = Array.isArray(o.optionsHi) ? o.optionsHi.map(function (x) { return stripLabel(clean(x, 400)); }) : [];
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
      subtopic: clean(o.subtopic, 120),
      idealTimeSec: Number.isFinite(ideal) && ideal >= 10 && ideal <= 600 ? Math.round(ideal) : null,
    },
  };
}

function validateAll(raw) {
  const list = listFrom(raw);
  const valid = [];
  const seen = {};
  let dropped = 0;
  for (let i = 0; i < list.length; i++) {
    const r = validateQuestion(list[i]);
    if (!r.ok) {
      dropped++;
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
  return { valid: valid, dropped: dropped };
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
async function runModel(env, messages, maxTokens, schema) {
  const base = { messages: messages, max_tokens: maxTokens, temperature: 0.4 };
  if (schema && env.USE_JSON_MODE === "1") {
    try {
      const r = await env.AI.run(MODEL, Object.assign({}, base, { response_format: { type: "json_schema", json_schema: schema } }));
      const parsed = extractJson(r && r.response !== undefined ? r.response : r);
      if (parsed) return parsed;
    } catch (e) {
      // JSON mode not available for this request; fall through to plain mode.
    }
  }
  const r2 = await env.AI.run(MODEL, base);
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
    'Reply with JSON only, shaped as {"questions": [ ... ]}.',
  ].join(NL);
}

async function generateBatch(env, p, n) {
  const messages = [
    { role: "system", content: "You are a senior paper setter for Indian government competitive exams (SSC, Railway, Banking, UPSC, State PSC, Police, Teaching, Defence). You write accurate bilingual Hindi and English MCQs and reply with strict JSON only." },
    { role: "user", content: generationPrompt(p, n) },
  ];
  const out = await runModel(env, messages, 4096, { name: "mcqs", schema: QUESTION_SCHEMA });
  return validateAll(out);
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
    const fuzzy = ex.indexOf("approximately") !== -1 || ex.indexOf("approx") !== -1 || ex.indexOf("$") !== -1;
    if (idx === q.answerIndex && a.confident === true && !fuzzy) kept.push(q);
    else disagreed++;
  });
  return { kept: kept, disagreed: disagreed, unchecked: unchecked };
}

async function handleGenerate(body, env) {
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
  batches.forEach(function (b) {
    valid = valid.concat(b.valid);
    dropped += b.dropped;
  });
  const checked = await selfCheck(env, p, valid);
  const questions = checked.kept.slice(0, count).map(shuffleOptions);
  return {
    status: 200,
    data: {
      ok: true,
      model: MODEL,
      questions: questions,
      dropped: dropped + checked.disagreed,
      disagreed: checked.disagreed,
      unchecked: checked.unchecked,
      debug: env.__dbg,
    },
  };
}

async function handleTopics(body, env) {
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
  return { status: 200, data: { ok: true, model: MODEL, topics: topics } };
}

// ------------------------------------------------------------------ entry
export default {
  async fetch(request, env) {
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
