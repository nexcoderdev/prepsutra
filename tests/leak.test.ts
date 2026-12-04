import { describe, expect, it, vi } from "vitest";
import { addToBlocklist, guessLeak, isBlocked, rejectReason, removeFromBlocklist, DEFAULT_EXCLUSIONS } from "@tk/db/pure";

describe("guessLeak", () => {
  it("flags 'cracked apk'", () => {
    expect(guessLeak("https://x.example/", "Testbook Pass cracked apk download")).not.toBeNull();
    expect(guessLeak("https://x.example/", "Exam app cracked APK")?.reason).toBe("crack");
  });
  it("flags 'leak' (English)", () => {
    expect(guessLeak("https://x.example/", "SSC paper leak news")?.reason).toBe("leak");
    expect(guessLeak("https://x.example/", "Leaked course videos")?.reason).toBe("leaked course");
  });
  it("flags 'लीक' (Hindi)", () => {
    expect(guessLeak("https://x.example/", "पेपर लीक हुआ")?.reason).toBe("लीक");
  });
  it("flags phrases hidden in the URL slug", () => {
    expect(guessLeak("https://x.example/paid-course-free/", "Home")).not.toBeNull();
  });
  it("does NOT flag ordinary 'crack SSC CGL' prep language", () => {
    expect(guessLeak("https://example.org/crack-ssc-cgl", "How to crack SSC CGL in 3 months")).toBeNull();
    expect(guessLeak("https://example.org/", "Crack SSC CGL", "Strategy to crack the exam")).toBeNull();
  });
  it("does not flag clean sites", () => {
    expect(guessLeak("https://studyvirus.com/", "StudyVirus — free practice questions", "Hindi mock tests")).toBeNull();
  });
});

describe("blocklist (pure helpers)", () => {
  it("add normalises, de-dupes and sorts", () => {
    const a = addToBlocklist([], "https://www.Bad-Site.com/x");
    expect(a).toEqual(["bad-site.com"]);
    expect(addToBlocklist(a, "bad-site.com")).toEqual(["bad-site.com"]);
    expect(addToBlocklist(a, "another.in")).toEqual(["another.in", "bad-site.com"]);
  });
  it("add does not mutate its input", () => {
    const list = ["a.com"];
    addToBlocklist(list, "b.com");
    expect(list).toEqual(["a.com"]);
  });
  it("isBlocked matches exact and subdomains", () => {
    const list = addToBlocklist([], "bad-site.com");
    expect(isBlocked("bad-site.com", list)).toBe(true);
    expect(isBlocked("https://m.bad-site.com/page", list)).toBe(true);
    expect(isBlocked("good-site.com", list)).toBe(false);
  });
  it("remove takes the domain out (normalised) and leaves the rest", () => {
    const list = ["a.com", "bad-site.com", "c.org"];
    const next = removeFromBlocklist(list, "https://www.bad-site.com/");
    expect(next).toEqual(["a.com", "c.org"]);
    expect(isBlocked("bad-site.com", next)).toBe(false);
    expect(removeFromBlocklist(next, "missing.com")).toEqual(next);
  });
  it("a blocked domain is rejected for discovery/manual add", () => {
    expect(rejectReason("bad-site.com", DEFAULT_EXCLUSIONS, ["bad-site.com"])).toBe("blocked");
  });
});

describe("blocklist (settings store, mocked Prisma)", () => {
  it("blockDomain / unblockDomain persist via setting upsert", async () => {
    vi.resetModules();
    const store = new Map<string, unknown>();
    vi.doMock("../packages/db/src/client", () => ({
      prisma: {
        setting: {
          findUnique: async ({ where }: { where: { key: string } }) =>
            store.has(where.key) ? { key: where.key, value: store.get(where.key) } : null,
          upsert: async ({ where, create, update }: { where: { key: string }; create: { value: unknown }; update: { value?: unknown } }) => {
            store.set(where.key, store.has(where.key) && update.value !== undefined ? update.value : create.value);
            return { key: where.key, value: store.get(where.key) };
          },
        },
      },
    }));
    const { blockDomain, unblockDomain, getBlocklist } = await import("../packages/db/src/settings");
    expect(await getBlocklist()).toEqual([]);
    expect(await blockDomain("https://www.Bad-Site.com/")).toEqual(["bad-site.com"]);
    expect(await blockDomain("other.in")).toEqual(["bad-site.com", "other.in"]);
    expect(store.get("blocklist")).toEqual(["bad-site.com", "other.in"]);
    expect(await unblockDomain("bad-site.com")).toEqual(["other.in"]);
    expect(await getBlocklist()).toEqual(["other.in"]);
    vi.doUnmock("../packages/db/src/client");
  });
});
