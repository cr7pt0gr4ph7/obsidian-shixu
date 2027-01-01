import { describe, expect, it } from "vitest";
import { dayCounts, doneArea, rowsOnDay } from "#task-views/today";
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

describe("completed tasks on a day", () => {
  /** The days from December 13 to 21 a task is on, with its area */
  const days = (md: string) => {
    const lists = [{ name: "A", tasks: parseMarkdown(md, "A:") }] as unknown as Parameters<typeof rowsOnDay>[0];
    return Array.from({ length: 9 }, (_, i) => `2026-12-${13 + i}`).flatMap((d) => rowsOnDay(lists, d, d === "2026-12-18").map((r) => `${d.slice(8)} ${doneArea(r.task, d)}`));
  };

  it.each([
    ["on time", "- [x] a 📅 2026-12-15 ✅ 2026-12-15", ["15 day"]],
    ["late", "- [x] a 📅 2026-12-15 ✅ 2026-12-18", ["15 other", "18 earlier"]],
    ["failed late", "- [-] a 📅 2026-12-15 ❌ 2026-12-18", ["15 other", "18 earlier"]],
    ["with a deadline alone, late", "- [x] a 🗓️ 2026-12-16 ✅ 2026-12-18", ["16 other", "18 earlier"]],
    ["with a start date alone, late", "- [x] a 🛫 2026-12-16 ✅ 2026-12-18", ["16 other", "18 earlier"]],
    ["without a date", "- [x] a ✅ 2026-12-18", ["18 day"]],
    ["without a completion date", "- [x] a 📅 2026-12-15", ["15 day"]],
    ["still open", "- [ ] a 📅 2026-12-15", ["15 null", "18 null"]],
    ["reopened with a left-over completion date", "- [/] a 📅 2026-12-20 ✅ 2026-12-14", ["20 null"]],
    ["within its range", "- [x] a 🛫 2026-12-14 📅 2026-12-16 ✅ 2026-12-15", ["14 other", "15 day", "16 other"]],
  ])("places a task %s", (_, md, expected) => expect(days(md)).toEqual(expected));

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Task completed ahead of its date]]
  it("places a task completed ahead of its date on both days", () => {
    expect(days("- [x] a 📅 2026-12-20 ✅ 2026-12-18")).toEqual(["18 day", "20 other"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Multi-day task completed after its last day]]
  it("places a multi-day task on its days and its completion date, not between them", () => {
    expect(days("- [x] a 🛫 2026-12-14 📅 2026-12-15 ✅ 2026-12-18")).toEqual(["14 other", "15 other", "18 earlier"]);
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
