import { describe, expect, it } from "vitest";
import {
  DEFAULT_EXCLUSIONS,
  isExcluded,
  isNoise,
  matchesDomainList,
  normalizeDomain,
  parseDomainList,
  rejectReason,
} from "@tk/db/pure";

describe("normalizeDomain", () => {
  it("strips protocol, www, path, query, port, credentials and trailing dot", () => {
    expect(normalizeDomain("https://www.Testbook.com/ssc?x=1#top")).toBe("testbook.com");
    expect(normalizeDomain("http://user:pw@example.org:8080/a/b")).toBe("example.org");
    expect(normalizeDomain("WWW2.Example.ORG.")).toBe("example.org");
    expect(normalizeDomain("//cdn.example.org/x")).toBe("cdn.example.org");
    expect(normalizeDomain("  studyvirus.com  ")).toBe("studyvirus.com");
  });
  it("returns empty string for empty input", () => {
    expect(normalizeDomain("")).toBe("");
    expect(normalizeDomain("   ")).toBe("");
  });
});

describe("isExcluded", () => {
  it("contains all 18 original brands", () => {
    expect(DEFAULT_EXCLUSIONS).toHaveLength(18);
  });
  it("matches exact domains, with or without www/protocol", () => {
    expect(isExcluded("testbook.com", DEFAULT_EXCLUSIONS)).toBe(true);
    expect(isExcluded("https://www.adda247.com/hi/", DEFAULT_EXCLUSIONS)).toBe(true);
    expect(isExcluded("WWW.UNACADEMY.COM", DEFAULT_EXCLUSIONS)).toBe(true);
  });
  it("matches subdomains by suffix", () => {
    expect(isExcluded("hindi.testbook.com", DEFAULT_EXCLUSIONS)).toBe(true);
    expect(isExcluded("https://blog.oliveboard.in/post", DEFAULT_EXCLUSIONS)).toBe(true);
  });
  it("does not match look-alike domains", () => {
    expect(isExcluded("nottestbook.com", DEFAULT_EXCLUSIONS)).toBe(false);
    expect(isExcluded("testbook.com.evil.org", DEFAULT_EXCLUSIONS)).toBe(false);
    expect(isExcluded("studyvirus.com", DEFAULT_EXCLUSIONS)).toBe(false);
  });
  it("supports leading-dot suffix entries", () => {
    expect(matchesDomainList("ssc.nic.in", [".nic.in"])).toBe(".nic.in");
    expect(matchesDomainList("nic.in.example.com", [".nic.in"])).toBeNull();
  });
});

describe("noise + rejectReason", () => {
  it("treats big platforms and gov portals as noise", () => {
    expect(isNoise("m.youtube.com")).toBe(true);
    expect(isNoise("ssc.gov.in")).toBe(true);
    expect(isNoise("mocktest.online")).toBe(false);
  });
  it("orders reasons excluded > noise > blocked > null", () => {
    expect(rejectReason("testbook.com", DEFAULT_EXCLUSIONS, ["testbook.com"])).toBe("excluded");
    expect(rejectReason("youtube.com", DEFAULT_EXCLUSIONS, ["youtube.com"])).toBe("noise");
    expect(rejectReason("bad.example", DEFAULT_EXCLUSIONS, ["bad.example"])).toBe("blocked");
    expect(rejectReason("sscstudy.com", DEFAULT_EXCLUSIONS, [])).toBeNull();
  });
  it("parses a textarea of domains", () => {
    expect(parseDomainList("https://www.b.com, a.com\n a.com  c.org/x")).toEqual(["a.com", "b.com", "c.org"]);
  });
});
