import { describe, expect, it } from "vitest";
import { humanDate, humanRepeat } from "#obsidian-plugin/dateLabels";
import { setLang } from "@quiet-tasks/i18n";

const NOW = "2026-12-05"; // Saturday

describe("humanRepeat", () => {
  it.each([
    ["every weekday", "每个工作日"],
    ["every 2 weeks", "每2周"],
    ["every year", "每年"],
  ])("zh: %s → %s", (rule, text) => {
    expect(humanRepeat(rule)).toBe(text);
  });

  it.each([
    ["every weekday", "Every weekday"],
    ["every month", "Monthly"],
    ["every 3 days", "Every 3 days"],
    ["every month on the 15th", "every month on the 15th"],
  ])("en: %s → %s", (rule, text) => {
    setLang("en");
    expect(humanRepeat(rule)).toBe(text);
  });
});

describe("humanDate", () => {
  it("en", () => {
    setLang("en");
    expect(humanDate("2026-12-06", NOW)).toBe("Tomorrow");
    expect(humanDate("2026-12-19", NOW)).toBe("12/19 Sat");
  });

  it("zh", () => {
    expect(humanDate("2026-12-06", NOW)).toBe("明天");
  });
});
