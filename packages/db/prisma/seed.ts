/**
 * Idempotent seed: default settings, sample websites, mock bank (+ optional legacy admin user).
 *   npm run db:seed            (from repo root)
 *
 * Optional legacy admin user: only when ADMIN_PASSWORD is set (env only, placeholder refused, never printed).
 */
import bcrypt from "bcryptjs";
import { prisma } from "../src/client";
import { DEFAULT_EXCLUSIONS, SETTING_KEYS } from "../src/constants";
import { defaultSettings } from "../src/settings";
import { validateRegistry } from "../src/exams";
import { cleanBank, insertQuestions, seedGeneratedBank, syncExams } from "../src/mockbank";
import { ensureDefaultChannels } from "../src/video";
import { SAMPLE_QUESTIONS } from "./sample-questions";

const DEV_DEFAULT_EMAIL = "admin@taiyarikosh.local";
/** Placeholder values from .env.example / docs that must never become a real password. */
const PLACEHOLDER_PASSWORDS = new Set(["change-me-to-a-strong-password", "changeme", "changeme123", "password", "admin123"]);

const DAY = 86_400_000;

const ACTIVE_SAMPLES = [
  {
    domain: "studyvirus.com",
    url: "https://studyvirus.com/",
    title: "StudyVirus — free practice questions for government exams",
    description:
      "Free practice questions in Hindi and English for Indian government exams: previous-year papers, chapter-wise sets and daily current affairs, no sign-up.",
    category: "Mock Tests",
    language: "BOTH",
  },
  {
    domain: "sscstudy.com",
    url: "https://sscstudy.com/",
    title: "SSC Study — free mock tests, PDFs & practice sets",
    description: "Free competitive exam preparation with mock tests, practice sets and PDF study material in Hindi & English.",
    category: "Study Material",
    language: "BOTH",
  },
  {
    domain: "mocktest.online",
    url: "https://mocktest.online/",
    title: "MockTest.online — free mock tests for SSC, Railway, Police & UPSC",
    description: "Free bilingual mock tests for UP Police, SSC CGL, Railway RRB, BPSC and more, with detailed solutions.",
    category: "Mock Tests",
    language: "BOTH",
  },
  {
    domain: "parikshasaathi.com",
    url: "https://parikshasaathi.com/",
    title: "Pariksha Saathi — free SSC, Bank, Railway & Police exam prep",
    description: "Free exam preparation for SSC, Bank, Railway and Police exams with current affairs practice in Hindi.",
    category: "Current Affairs",
    language: "BOTH",
  },
];

// Clearly fictional (example.com is reserved by IANA) so no real site is mislabelled as dead.
const DELETED_SAMPLES = [
  {
    domain: "old-hindi-test.example.com",
    url: "https://old-hindi-test.example.com/",
    title: "Old Hindi Test (example dead site)",
    description: "Fictional sample showing how a dead site appears on the deleted-websites page.",
    category: "Mock Tests",
  },
  {
    domain: "hindi-exam-archive.example.com",
    url: "https://hindi-exam-archive.example.com/",
    title: "Hindi Exam Archive (example dead site)",
    description: "Fictional sample: removed after 3 consecutive failed health checks.",
    category: "Previous Year Papers",
  },
];

async function main() {
  // The admin panel was removed; a login user is only created when ADMIN_PASSWORD is set (legacy, optional).
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!password) {
    console.log("• ADMIN_PASSWORD not set — skipping admin user (no admin panel any more)");
  } else {
    const email = (process.env.ADMIN_EMAIL || DEV_DEFAULT_EMAIL).trim().toLowerCase();
    if (PLACEHOLDER_PASSWORDS.has(password.trim().toLowerCase())) {
      throw new Error("ADMIN_PASSWORD is still a placeholder value — change it to your own strong password.");
    }
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { email },
      create: { email, name: "Admin", password: hash, role: "ADMIN" },
      update: { password: hash, role: "ADMIN" },
    });
    console.log(`✓ admin user ensured: ${email} (password taken from env, not printed)`);
  }

  const d = defaultSettings();
  const settings: Array<[string, unknown]> = [
    [SETTING_KEYS.exclusionList, DEFAULT_EXCLUSIONS],
    [SETTING_KEYS.blocklist, []],
    [SETTING_KEYS.checkIntervalHours, d.checkIntervalHours],
    [SETTING_KEYS.maxConsecutiveFailures, d.maxConsecutiveFailures],
    [SETTING_KEYS.autoApprove, d.autoApprove],
  ];
  for (const [key, value] of settings) {
    // create-only: never overwrite what an admin saved
    await prisma.setting.upsert({ where: { key }, create: { key, value: value as object }, update: {} });
  }
  console.log("✓ settings ensured");

  const now = new Date();
  for (const s of ACTIVE_SAMPLES) {
    await prisma.website.upsert({
      where: { domain: s.domain },
      update: {},
      create: { ...s, status: "ACTIVE", sourceQuery: "seed", lastSeenOnlineAt: now, metadata: { seed: true } },
    });
  }
  const ninetyDaysAgo = new Date(now.getTime() - 90 * DAY);
  for (const s of DELETED_SAMPLES) {
    await prisma.website.upsert({
      where: { domain: s.domain },
      update: {},
      create: {
        ...s,
        language: "HINDI",
        status: "DELETED",
        consecutiveFailures: 3,
        lastStatusCode: 404,
        lastCheckedAt: now,
        lastSeenOnlineAt: ninetyDaysAgo,
        sourceQuery: "seed",
        metadata: { seed: true, fictional: true },
      },
    });
  }
  console.log(`✓ ${ACTIVE_SAMPLES.length} active + ${DELETED_SAMPLES.length} deleted sample websites ensured`);

  // ---- Mock test platform (additive, idempotent) ----
  const problems = validateRegistry();
  if (problems.length) console.warn(`! exam registry problems:\n  ${problems.join("\n  ")}`);
  const exams = await syncExams();
  console.log(`✓ ${exams} exams synced from packages/db/src/exams`);
  // Starter questions: source SAMPLE (hand-written, verified). Deduped by content hash, so re-running is safe.
  const ins = await insertQuestions(SAMPLE_QUESTIONS);
  console.log(`✓ sample questions: ${ins.inserted} new, ${ins.duplicates} already present (source SAMPLE, never PYQ)`);
  await ensureDefaultChannels();
  console.log("✓ default YouTube channels ensured (create-only)");
  // Hide questions that need a figure / look cut off / have broken math; repair fixable text. Never fails the deploy.
  try {
    const c = await cleanBank({ budgetMs: 90_000 });
    console.log(`✓ bank clean: scanned ${c.scanned}, hidden ${c.hidden}, repaired ${c.fixed} ${JSON.stringify(c.reasons)}`);
  } catch (err) {
    console.warn("! bank clean skipped:", err instanceof Error ? err.message : err);
  }
  // Procedural (non-AI) questions with computed answers + generated figures: tops every generator topic up to its
  // target so full mocks fill without Workers AI. Idempotent (content hash), bounded, never fails the deploy.
  if (process.env.SKIP_GEN_SEED !== "1") {
    try {
      const g = await seedGeneratedBank({ maxTotal: Number(process.env.GEN_SEED_MAX) || 6000, budgetMs: 150_000 });
      console.log(`✓ generated questions: +${g.inserted} in ${g.ms} ms across ${g.topics.length} topics (source GEN)`);
    } catch (err) {
      console.warn("! generated seed skipped:", err instanceof Error ? err.message : err);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
