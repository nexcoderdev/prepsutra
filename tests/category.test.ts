import { describe, expect, it } from "vitest";
import { detectLang, guessCategory } from "@tk/db/pure";

describe("guessCategory", () => {
  const cases: Array<[string, string | null, string]> = [
    ["Free Hindi Mock Test for SSC CGL", null, "Mock Tests"],
    ["हिंदी व्याकरण — संधि और समास", null, "Hindi Grammar"],
    ["Daily Current Affairs in Hindi", "करंट अफेयर्स quiz", "Current Affairs"],
    ["UP Police Previous Year Question Papers", null, "Previous Year Papers"],
    ["Hindi Typing Test (Krutidev & Mangal)", null, "Typing"],
    ["Hindi Study Material and Notes PDF", null, "Study Material"],
    ["Hindi exam video lectures on YouTube", null, "YouTube"],
    ["Sarkari Naukri Hindi blog", "latest articles", "Blogs"],
  ];
  it.each(cases)("%s -> %s", (title, desc, expected) => {
    expect(guessCategory(title, desc)).toBe(expected);
  });

  it("falls back to Others", () => {
    expect(guessCategory("Welcome to our homepage")).toBe("Others");
    expect(guessCategory("", null)).toBe("Others");
  });

  it("uses priority order: Mock Tests beats Grammar", () => {
    expect(guessCategory("Hindi grammar mock test")).toBe("Mock Tests");
  });

  it("reads the description too", () => {
    expect(guessCategory("Hindi Hub", "हिंदी व्याकरण के नोट्स")).toBe("Hindi Grammar");
  });
});

describe("detectLang", () => {
  it("Devanagari -> HINDI, otherwise BOTH", () => {
    expect(detectLang("हिंदी व्याकरण")).toBe("HINDI");
    expect(detectLang("Hindi grammar quiz")).toBe("BOTH");
    expect(detectLang("")).toBe("BOTH");
  });
});
