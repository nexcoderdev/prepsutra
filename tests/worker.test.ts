import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import worker from "../workers/prepsutra-ai/worker.js";

const SRC = readFileSync(new URL("../workers/prepsutra-ai/worker.js", import.meta.url), "utf8");

function q(i: number, answerIndex = 1) {
  return {
    questionEn: `Sample question number ${i}?`,
    questionHi: `नमूना प्रश्न ${i}?`,
    optionsEn: [`a${i}`, `b${i}`, `c${i}`, `d${i}`],
    optionsHi: [`क${i}`, `ख${i}`, `ग${i}`, `घ${i}`],
    answerIndex,
    explanationEn: "because",
    explanationHi: "क्योंकि",
    wrongReasonsEn: ["w0", "", "w2", "w3"],
    wrongReasonsHi: ["w0", "", "w2", "w3"],
    difficulty: "MEDIUM",
  };
}

/** Fake Workers AI: first call per batch returns questions, the self-check returns answers. */
function fakeAI(opts: { disagreeOn?: number[]; bad?: boolean } = {}) {
  const calls: unknown[] = [];
  return {
    calls,
    async run(_model: string, input: { messages: Array<{ content: string }> }) {
      calls.push(input);
      const prompt = input.messages[1]!.content;
      if (prompt.includes("Solve each question")) {
        const n = (prompt.match(/^Q\d+:/gm) ?? []).length;
        return { response: { answers: Array.from({ length: n }, (_, i) => ({ i, answerIndex: opts.disagreeOn?.includes(i) ? 0 : 1, confident: true })) } };
      }
      if (prompt.includes("For each video title")) {
        return { response: JSON.stringify({ topics: [{ index: 0, relevant: true, examSlug: "ssc-cgl", subject: "quant", topic: "profit-loss", focus: "Profit and Loss", focusHi: "लाभ और हानि" }, { index: 1, relevant: true, subject: "quant", topic: "made-up" }] }) };
      }
      const m = prompt.match(/Write exactly (\d+)/);
      const n = Number(m?.[1] ?? 1);
      const items = Array.from({ length: n }, (_, i) => q(i + calls.length * 10));
      if (opts.bad) items.push({ ...q(99), optionsEn: ["only", "three", "opts"] } as never);
      // Return as a fenced string to exercise the extractor.
      return { response: "Here you go:\n```json\n" + JSON.stringify({ questions: items }) + "\n```" };
    },
  };
}

const env = (ai: unknown) => ({ AI: ai, PS_KEY: "secret-key" });
const post = (path: string, body: unknown, key = "secret-key", origin = "https://prepsutra-web.vercel.app") =>
  new Request(`https://w.example${path}`, { method: "POST", headers: { "content-type": "application/json", "x-ps-key": key, origin }, body: JSON.stringify(body) });

describe("prepsutra-ai worker", () => {
  it("contains zero backslash characters (dashboard paste safe)", () => {
    expect(SRC.includes(String.fromCharCode(92))).toBe(false);
  });

  it("rejects missing or wrong key", async () => {
    const res = await worker.fetch(post("/generate", {}, "nope"), env(fakeAI()));
    expect(res.status).toBe(401);
  });

  it("answers CORS preflight for the web origin only", async () => {
    const ok = await worker.fetch(new Request("https://w.example/generate", { method: "OPTIONS", headers: { origin: "https://prepsutra-web.vercel.app" } }), env(fakeAI()));
    expect(ok.status).toBe(204);
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://prepsutra-web.vercel.app");
    const bad = await worker.fetch(new Request("https://w.example/generate", { method: "OPTIONS", headers: { origin: "https://evil.example" } }), env(fakeAI()));
    expect(bad.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("generates, validates, self-checks and shuffles options", async () => {
    const ai = fakeAI({ disagreeOn: [2], bad: true });
    const res = await worker.fetch(post("/generate", { exam: "SSC CGL", subject: "Quant", topic: "Percentage", count: 7 }), env(ai));
    expect(res.status).toBe(200);
    const j = (await res.json()) as { ok: boolean; questions: Array<ReturnType<typeof q>>; disagreed: number; dropped: number };
    expect(j.ok).toBe(true);
    expect(j.disagreed).toBe(1); // one disagreement dropped by the self-check
    expect(j.questions).toHaveLength(6);
    expect(j.dropped).toBeGreaterThanOrEqual(3); // 2 malformed + 1 disagreement
    for (const item of j.questions) {
      // after shuffling the correct option text is still the "b" option and its wrong-reason is empty
      expect(item.optionsEn[item.answerIndex]!.startsWith("b")).toBe(true);
      expect(item.wrongReasonsEn[item.answerIndex]).toBe("");
      expect(item.optionsHi[item.answerIndex]!.startsWith("ख")).toBe(true);
    }
  });

  it("maps video titles to catalogue topics only", async () => {
    const res = await worker.fetch(
      post("/topics", { titles: ["Profit Loss one shot", "Random"], exams: [{ slug: "ssc-cgl", name: "SSC CGL" }], catalogue: { quant: ["profit-loss", "percentage"] } }),
      env(fakeAI()),
    );
    const j = (await res.json()) as { ok: boolean; topics: Array<{ topic: string; examSlug: string | null }> };
    expect(j.ok).toBe(true);
    expect(j.topics).toHaveLength(1);
    expect(j.topics[0]!.topic).toBe("profit-loss");
    expect(j.topics[0]!.examSlug).toBe("ssc-cgl");
  });

  it("reports a missing AI binding instead of crashing", async () => {
    const res = await worker.fetch(post("/generate", { subject: "x", topic: "y" }), { PS_KEY: "secret-key" });
    expect(res.status).toBe(503);
  });
});
