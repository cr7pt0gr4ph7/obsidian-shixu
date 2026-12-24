import { describe, expect, it } from "vitest";
import { dayCounts } from "#obsidian-plugin/features/today/today";
import { dayOffDates, postponedDays } from "@quiet-tasks/task-parser/taskDates";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";

const rows = (md: string) => parseMarkdown(md, "A:").map((task) => ({ task }));

describe("dayCounts", () => {
  it.each([
    ["a plain day", "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21", { done: 1, failed: 0, openEnds: 1, openContinues: 0 }],
    ["a failed task", "- [-] a 📅 2026-12-21 ❌ 2026-12-21", { done: 0, failed: 1, openEnds: 0, openContinues: 0 }],
    ["a multi-day task on a middle day", "- [ ] a 🛫 2026-12-20 📅 2026-12-22", { done: 0, failed: 0, openEnds: 0, openContinues: 1 }],
    ["a start-date-only task", "- [ ] a 🛫 2026-12-21", { done: 0, failed: 0, openEnds: 1, openContinues: 0 }],
    ["an overdue task on today", "- [ ] a 📅 2026-12-18", { done: 0, failed: 0, openEnds: 1, openContinues: 0 }],
  ])("counts %s", (_, md, expected) => {
    expect(dayCounts(rows(md), "2026-12-21", "")).toEqual(expected);
  });

  it("counts a multi-day task on its last day as ending", () => {
    expect(dayCounts(rows("- [ ] a 🛫 2026-12-20 📅 2026-12-22"), "2026-12-22", "").openEnds).toBe(1);
  });

  it("leaves day-off tasks out", () => {
    expect(dayCounts(rows("- [ ] Holiday #off 📅 2026-12-21\n- [x] a ✅ 2026-12-21"), "2026-12-21", "off")).toEqual({ done: 1, failed: 0, openEnds: 0, openContinues: 0 });
  });
});

describe("days off", () => {
  it("covers the range of a multi-day day-off task, also across a month", () => {
    expect([...dayOffDates(parseMarkdown("- [ ] V #off 🛫 2026-12-30 📅 2027-01-02", "A:"), "off")]).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("matches the tag without case", () => {
    expect([...dayOffDates(parseMarkdown("- [ ] V #Off 📅 2026-12-16", "A:"), "off")]).toEqual(["2026-12-16"]);
  });

  it("counts the postponed days that are not days off", () => {
    expect(postponedDays("2026-12-18", "2026-12-28", new Set(["2026-12-19", "2026-12-20"]))).toBe(8);
    expect(postponedDays("2026-12-18", "2026-12-21", new Set())).toBe(3);
  });
});
