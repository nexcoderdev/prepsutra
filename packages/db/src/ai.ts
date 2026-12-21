/**
 * Server-only client for the "prepsutra-ai" Cloudflare Worker (Workers AI, Llama 3.3 70B).
 * Env: AI_WORKER_URL (e.g. https://prepsutra-ai.<account>.workers.dev) + AI_WORKER_KEY (= the Worker's PS_KEY secret).
 * Every function degrades gracefully: when the env is missing or the Worker fails, callers get an empty result + reason.
 */
import { SUBJECTS, TOPICS, isKnownTopic } from "./exams/topics";
import { validateGenerated, type QuestionInput } from "./mock/validate";
import { isVisualTopic } from "./mock/quality";

export interface AiConfig {
  url: string;
  key: string;
}

export function aiConfig(): AiConfig | null {
  const url = (process.env.AI_WORKER_URL ?? "").trim().replace(/\/+$/, "");
  const key = (process.env.AI_WORKER_KEY ?? "").trim();
  if (!url || !key || !/^https?:\/\//.test(url)) return null;
  return { url, key };
}

export function aiConfigured(): boolean {
  return aiConfig() !== null;
}

async function post<T>(path: string, body: unknown, timeoutMs: number): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const cfg = aiConfig();
  if (!cfg) return { ok: false, error: "AI_WORKER_URL / AI_WORKER_KEY not configured" };
  try {
    const res = await fetch(`${cfg.url}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-ps-key": cfg.key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: `worker HTTP ${res.status}: ${text.slice(0, 200)}` };
    return { ok: true, data: JSON.parse(text) as T };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface GenerateParams {
  exam: string;
  examName: string;
  subject: string;
  topic: string;
  /** free-text focus, e.g. a trending topic title from a video */
  focus?: string;
  count: number;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | "MIXED";
  pyqStyle?: boolean;
}

export interface AiUsage {
  calls: number;
  promptTokens: number;
  completionTokens: number;
  /** Workers AI neurons for this request (free tier: 10,000 per day) */
  neurons: number;
  measured: boolean;
}

export interface GenerateResult {
  questions: QuestionInput[];
  dropped: number;
  reasons?: string[];
  usage?: AiUsage;
  error?: string;
}

/** Neurons for one 5-question /generate call (Llama 4 Scout writes, Llama 3.3 70B checks): measured 250–480 in Dec 2026. */
export const EST_NEURONS_PER_CALL = 500;

export async function aiGenerate(p: GenerateParams, timeoutMs = 55_000): Promise<GenerateResult> {
  // Figure topics are written only by the procedural generators (real SVG figures) — never by the AI.
  if (isVisualTopic(p.subject, p.topic)) return { questions: [], dropped: 0, error: "figure topic: AI never writes these (procedural generators only)" };
  const subjectName = (SUBJECTS as Record<string, { en: string }>)[p.subject]?.en ?? p.subject;
  const topicName = (TOPICS as Record<string, Record<string, { en: string; hi: string }>>)[p.subject]?.[p.topic];
  const r = await post<{ ok: boolean; questions?: unknown; dropped?: number; reasons?: string[]; usage?: AiUsage; error?: string }>(
    "/generate",
    {
      exam: p.examName,
      examSlug: p.exam,
      subject: subjectName,
      topic: p.focus ? `${topicName?.en ?? p.topic}: ${p.focus}` : topicName?.en ?? p.topic,
      topicHi: topicName?.hi,
      count: Math.max(1, Math.min(10, Math.round(p.count))),
      difficulty: p.difficulty ?? "MIXED",
      pyqStyle: p.pyqStyle ?? true,
    },
    timeoutMs,
  );
  if (!r.ok) return { questions: [], dropped: 0, error: r.error };
  if (!r.data.ok) return { questions: [], dropped: 0, error: r.data.error ?? "worker returned ok=false" };
  // Defence in depth: validate again on our side.
  const v = validateGenerated(r.data.questions ?? []);
  return {
    questions: v.valid,
    dropped: (r.data.dropped ?? 0) + v.dropped.length,
    reasons: [...(r.data.reasons ?? []), ...v.dropped.map((d) => d.reason)].slice(0, 20),
    usage: r.data.usage,
  };
}

export interface TopicHit {
  index: number;
  examSlug: string | null;
  subject: string;
  topic: string;
  focus: string;
  focusHi: string;
}

/** Ask the Worker which exam topic each video title teaches. Only catalogue topics are kept. */
export async function aiExtractTopics(titles: string[], exams: Array<{ slug: string; name: string }>): Promise<{ hits: TopicHit[]; error?: string }> {
  if (titles.length === 0) return { hits: [] };
  const catalogue: Record<string, string[]> = {};
  for (const [s, topics] of Object.entries(TOPICS)) catalogue[s] = Object.keys(topics);
  const r = await post<{ ok: boolean; topics?: unknown; error?: string }>("/topics", { titles: titles.slice(0, 40), exams, catalogue }, 55_000);
  if (!r.ok) return { hits: [], error: r.error };
  if (!r.data.ok || !Array.isArray(r.data.topics)) return { hits: [], error: r.data.error ?? "bad /topics response" };
  const slugs = new Set(exams.map((e) => e.slug));
  const hits: TopicHit[] = [];
  for (const raw of r.data.topics as unknown[]) {
    if (!raw || typeof raw !== "object") continue;
    const o = raw as Record<string, unknown>;
    const index = Number(o.index);
    const subject = String(o.subject ?? "");
    const topic = String(o.topic ?? "");
    if (!Number.isInteger(index) || index < 0 || index >= titles.length) continue;
    if (o.relevant === false || !isKnownTopic(subject, topic)) continue;
    const examSlug = typeof o.examSlug === "string" && slugs.has(o.examSlug) ? o.examSlug : null;
    hits.push({
      index,
      examSlug,
      subject,
      topic,
      focus: String(o.focus ?? o.topicName ?? "").slice(0, 120),
      focusHi: String(o.focusHi ?? o.topicNameHi ?? "").slice(0, 120),
    });
  }
  return { hits };
}
