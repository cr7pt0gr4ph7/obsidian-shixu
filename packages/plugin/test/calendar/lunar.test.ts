import { describe, expect, it } from "vitest";
import { dayLabel, solarToLunar } from "#obsidian-plugin/calendar/lunar";

const date = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

describe("solarToLunar / dayLabel", () => {
  it.each([
    // [Gregorian date, lunar month, lunar day, lunar text, day label]
    ["2026-02-17", 1, 1, "正月", "春节"],
    ["2026-09-25", 8, 15, "十五", "中秋节"],
    ["2026-12-05", 10, 27, "廿七", "廿七"],
    ["2026-12-07", 10, 29, "廿九", "大雪"],
    ["2026-12-22", 11, 14, "十四", "冬至"],
    ["2026-12-24", 11, 16, "十六", "平安夜"],
    ["2027-01-01", 11, 24, "廿四", "元旦"],
    ["2026-02-04", 12, 17, "十七", "立春"],
    ["2026-06-19", 5, 5, "初五", "端午节"],
    ["2027-02-05", 12, 29, "廿九", "除夕"],
    ["2027-02-06", 1, 1, "正月", "春节"],
    ["2025-01-28", 12, 29, "廿九", "除夕"],
    ["2025-01-29", 1, 1, "正月", "春节"],
    ["2024-02-10", 1, 1, "正月", "春节"],
    ["2025-10-06", 8, 15, "十五", "中秋节"],
    ["2026-08-19", 7, 7, "初七", "七夕节"],
  ] as const)("%s → %i月%i %s | %s", (s, month, day, text, label) => {
    expect(solarToLunar(date(s))).toMatchObject({ month, day, text });
    expect(dayLabel(date(s))).toBe(label);
  });
});
