import { describe, expect, it } from "vitest";
import { isLikelyLesson, isValidChannelId, parsePyqImport, parseYoutubeFeed, parseCsv } from "@tk/db/mock";
import { EXAM_SLUGS } from "@tk/db/exams";

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
 <yt:channelId>UC9IBv9i3bTd6zKS2hlj7-Bw</yt:channelId>
 <title>Parcham Classes</title>
 <entry>
  <id>yt:video:abc123def45</id>
  <yt:videoId>abc123def45</yt:videoId>
  <yt:channelId>UC9IBv9i3bTd6zKS2hlj7-Bw</yt:channelId>
  <title>Complete Profit &amp; Loss One Shot | SSC CGL</title>
  <published>2026-12-17T10:00:00+00:00</published>
 </entry>
 <entry>
  <yt:videoId>zzz999yyy88</yt:videoId>
  <title>#shorts quick trick</title>
  <published>2026-12-16T10:00:00+00:00</published>
 </entry>
</feed>`;

describe("YouTube feed", () => {
  it("parses entries", () => {
    const r = parseYoutubeFeed(FEED);
    expect(r.channelTitle).toBe("Parcham Classes");
    expect(r.videos).toHaveLength(2);
    expect(r.videos[0]!.title).toBe("Complete Profit & Loss One Shot | SSC CGL");
    expect(r.videos[0]!.url).toBe("https://www.youtube.com/watch?v=abc123def45");
    expect(r.videos[1]!.channelId).toBe("UC9IBv9i3bTd6zKS2hlj7-Bw");
  });
  it("filters shorts and promos", () => {
    expect(isLikelyLesson("#shorts quick trick")).toBe(false);
    expect(isLikelyLesson("New Batch Launching today")).toBe(false);
    expect(isLikelyLesson("Indian Polity: Fundamental Rights MCQ")).toBe(true);
  });
  it("validates channel ids", () => {
    expect(isValidChannelId("UC9IBv9i3bTd6zKS2hlj7-Bw")).toBe(true);
    expect(isValidChannelId("@parcham")).toBe(false);
  });
});

describe("PYQ import", () => {
  const slugs = new Set(EXAM_SLUGS);
  const row = {
    examSlug: "ssc-cgl", year: 2023, shift: "14 July S1", sourceRef: "SSC official answer key PDF",
    subject: "quant", topic: "percentage",
    questionEn: "If 20% of x is 50, find x.", questionHi: "यदि x का 20% 50 है, तो x ज्ञात कीजिए।",
    optionsEn: ["250", "200", "300", "150"], optionsHi: ["250", "200", "300", "150"], answerIndex: 0,
    explanationEn: "x = 50 × 5 = 250", explanationHi: "x = 50 × 5 = 250",
  };
  it("accepts JSON rows with year + source", () => {
    const r = parsePyqImport(JSON.stringify([row]), slugs);
    expect(r.errors).toEqual([]);
    expect(r.rows[0]!.year).toBe(2023);
  });
  it("rejects rows without year or source reference (PYQ honesty)", () => {
    const r = parsePyqImport(JSON.stringify([{ ...row, year: undefined }, { ...row, sourceRef: "" }, { ...row, topic: "nope" }]), slugs);
    expect(r.rows).toHaveLength(0);
    expect(r.errors.map((e) => e.row)).toEqual([1, 2, 3]);
  });
  it("parses CSV with quoted commas and 1-based / letter answers", () => {
    const header = "examSlug,year,shift,sourceRef,subject,topic,questionEn,questionHi,optionA_en,optionB_en,optionC_en,optionD_en,optionA_hi,optionB_hi,optionC_hi,optionD_hi,answer,explanationEn,explanationHi,difficulty";
    const line1 = `ssc-cgl,2022,S2,"SSC key, 2022",quant,percentage,"Find 10% of 90, quickly",90 का 10%,9,10,8,18,9,10,8,18,1,90/10 = 9,90/10 = 9,EASY`;
    const line2 = `ssc-cgl,2022,S2,"SSC key, 2022",quant,percentage,Find 20% of 90,90 का 20%,9,10,18,8,9,10,18,8,C,0.2 × 90,0.2 × 90,EASY`;
    const r = parsePyqImport([header, line1, line2].join("\n"), slugs);
    expect(r.errors).toEqual([]);
    expect(r.rows[0]!.questionEn).toBe("Find 10% of 90, quickly");
    expect(r.rows[0]!.answerIndex).toBe(0);
    expect(r.rows[1]!.answerIndex).toBe(2);
    expect(parseCsv('a,"b ""q""",c')[0]).toEqual(["a", 'b "q"', "c"]);
  });
});
