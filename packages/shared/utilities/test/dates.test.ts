import { describe, expect, it } from "vitest";
import { fmtDate, nextSaturday, overdueDays, parseDate } from "#utilities/dates";

const NOW = "2026-12-05"; // Saturday

describe("nextSaturday", () => {
  it.each([
    ["2026-12-05", "2026-12-05"], // Saturday: today
    ["2026-12-06", "2026-12-12"], // Sunday: six days later
    ["2026-12-02", "2026-12-05"], // Wednesday
    ["2026-12-04", "2026-12-05"], // Friday
    ["2026-12-31", "2027-01-02"], // across the year end
  ])("%s → %s", (from, sat) => {
    expect(fmtDate(nextSaturday(parseDate(from)!))).toBe(sat);
  });
});

describe("overdueDays", () => {
  it("counts days overdue", () => expect(overdueDays("2026-12-03", NOW)).toBe(2));
  it("is zero for future dates", () => expect(overdueDays("2026-12-06", NOW)).toBe(0));
});
