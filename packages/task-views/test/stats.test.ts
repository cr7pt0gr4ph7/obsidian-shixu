import { describe, expect, it } from "vitest";
import {
  barKindOf,
  buildYearReviewMarkdown,
  changePeriodKind,
  comparisonRange,
  completionDay,
  completionsByDay,
  computeStats,
  customPeriod,
  longestStreak,
  periodContaining,
  periodLabel,
  shiftPeriod,
  streakFrom,
  type StreakRules,
} from "#task-views/stats";
import { setLang } from "@quiet-tasks/i18n";
import type { ListInfo } from "@quiet-tasks/task-parser/model";
import type { StatsStore } from "#task-views/store";
import { dayOffDates } from "@quiet-tasks/task-parser/taskDates";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";

// A Saturday; the week starts on Monday 2026-11-30
const NOW = "2026-12-05";

const makeStore = (lists: Record<string, string>, dayOffTag = ""): StatsStore => {
  const infos = Object.entries(lists).map(([name, md]) => ({ name, path: `T/${name}.md`, frontmatter: "", preamble: "", tasks: parseMarkdown(md, name + ":") })) as unknown as ListInfo[];
  return {
    lists: infos,
    focusEntries: [],
    getSettings: () => ({ contexts: [], restDays: [], allowMissedDay: false, dailyGoal: 0 }),
    dayOffTag: () => dayOffTag,
    dayOffDates: () => dayOffDates(infos.flatMap((l) => l.tasks), dayOffTag),
    colorOf: () => "blue",
    iconOf: () => "list",
  };
};

const store = makeStore({
  A: "- [x] done today ✅ 2026-12-05\n- [x] done yesterday ✅ 2026-12-04\n- [ ] due today 📅 2026-12-05 [重要::是] [紧急::是]\n",
  B: "- [x] done last week ✅ 2026-11-25\n- [ ] overdue 📅 2026-12-01\n- [ ] important [重要::是]\n",
});

describe("computeStats", () => {
  const s = computeStats(store, { now: NOW });

  it("computes the KPI values", () => {
    expect(s.kpis.map((k) => [k.tone, k.value])).toEqual([
      ["green", "1"],
      ["purple", "2"],
      ["orange", expect.stringContaining("2")],
      ["blue", "3"],
    ]);
    // 1 of 3 tasks due today done
    expect(s.kpis[0].sub).toContain("33");
  });

  it("counts open tasks by quadrant", () => {
    expect(s.quadrants.map((q) => [q.count, q.pct])).toEqual([
      [1, 33],
      [1, 33],
      [0, 0],
      [1, 33],
    ]);
  });

  it("shows the current month by default, with a bar per day and empty slots after today", () => {
    expect(s.period).toEqual({ kind: "month", start: "2026-12-01", end: "2026-12-31" });
    expect(s.bars).toHaveLength(31);
    expect(s.bars[4]).toMatchObject({ start: NOW, count: 1, current: true, state: "bar", showValue: true, height: "100%", label: "5" });
    expect(s.bars[2]).toMatchObject({ start: "2026-12-03", count: 0, showValue: false, height: "4px", label: "" });
    expect(s.bars.filter((b) => b.state === "empty")).toHaveLength(26);
  });

  it("summarizes each list for the period", () => {
    expect(s.lists.map((l) => [l.name, l.open, l.donePeriod, l.done, l.pct])).toEqual([
      ["A", 1, 2, 2, 67],
      ["B", 2, 0, 1, 0],
    ]);
  });

  it("lists the period's completed tasks by day, newest first", () => {
    expect(s.log.map((d) => [d.date, d.items.map((i) => i.title)])).toEqual([
      ["2026-12-05", ["done today"]],
      ["2026-12-04", ["done yesterday"]],
    ]);
    expect(s.logTotal).toBe(2);
  });

  it("keeps the streak while nothing is done today yet", () => {
    const streak = (now: string) => computeStats(store, { now }).kpis[2].value;
    expect(streak("2026-12-06")).toBe(streak(NOW));
  });

  it("compares a running month with the same days of the month before", () => {
    setLang("en");
    expect(computeStats(store, { now: NOW }).summary).toBe("2 done · +2 vs the same days of the previous month");
  });

  it("counts only the tasks the filter accepts", () => {
    const f = computeStats(store, { now: NOW, counted: (_t, list) => list === "B", hideEmptyLists: true });
    expect(f.kpis[3].value).toBe("2");
    expect(f.lists.map((l) => l.name)).toEqual(["B"]);
    expect(f.log).toEqual([]);
  });

  it("narrows the log to a selection without changing the other figures", () => {
    const f = computeStats(store, { now: NOW, selection: { kind: "weekday", day: 4 } });
    expect(f.log.map((d) => d.date)).toEqual(["2026-12-04"]);
    expect(f.summary).toBe(computeStats(store, { now: NOW }).summary);
    expect(f.tags).toEqual(computeStats(store, { now: NOW }).tags);
  });
});

describe("tags in different cases", () => {
  // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#Top tags in different cases]]
  it("counts them as one tag in the most used spelling", () => {
    const store = makeStore({ Home: "- [x] a #X ✅ 2026-12-01\n- [x] b #x ✅ 2026-12-01\n- [x] c #x ✅ 2026-12-02" });
    expect(computeStats(store, { now: NOW, period: periodContaining("month", NOW) }).tags).toEqual([{ tag: "x", count: 3, width: 100 }]);
  });
});

describe("periods", () => {
  it.each([
    ["week", "2026-12-18", "2026-12-14", "2026-12-20", "2026-12-14 ~ 2026-12-20"],
    ["month", "2026-02-10", "2026-02-01", "2026-02-28", "Feb 2026"],
    ["quarter", "2026-12-18", "2026-10-01", "2026-12-31", "Q4 2026"],
    ["year", "2026-12-18", "2026-01-01", "2026-12-31", "2026"],
  ] as const)("finds the %s that contains %s", (kind, day, start, end, label) => {
    setLang("en");
    const p = periodContaining(kind, day);
    expect(p).toEqual({ kind, start, end });
    expect(periodLabel(p)).toBe(label);
  });

  it("labels quarters and years in Chinese", () => {
    expect(periodLabel(periodContaining("quarter", "2026-05-01"))).toBe("2026年第2季度");
    expect(periodLabel(periodContaining("year", "2026-05-01"))).toBe("2026年");
  });

  it("pages through periods; a custom range moves by its length", () => {
    expect(shiftPeriod(periodContaining("month", "2026-03-31"), -1)).toEqual({ kind: "month", start: "2026-02-01", end: "2026-02-28" });
    expect(shiftPeriod(periodContaining("quarter", "2026-12-01"), 1)).toEqual({ kind: "quarter", start: "2027-01-01", end: "2027-03-31" });
    expect(shiftPeriod(customPeriod("2026-11-05", "2026-11-10"), -1)).toEqual({ kind: "custom", start: "2026-10-30", end: "2026-11-04" });
  });

  it("changes the kind of period around today, or around the first day of a past period", () => {
    expect(changePeriodKind(periodContaining("year", "2026-06-01"), "month", "2026-12-18")).toEqual(periodContaining("month", "2026-12-18"));
    expect(changePeriodKind(periodContaining("year", "2025-06-01"), "week", "2026-12-18")).toEqual({ kind: "week", start: "2024-12-30", end: "2025-01-05" });
    expect(changePeriodKind(periodContaining("month", "2026-11-01"), "custom", "2026-12-18")).toEqual({ kind: "custom", start: "2026-11-01", end: "2026-11-30" });
  });

  it("swaps From and To of a custom range", () => {
    expect(customPeriod("2026-11-10", "2026-11-05")).toEqual({ kind: "custom", start: "2026-11-05", end: "2026-11-10" });
  });

  it("compares past, running and custom periods", () => {
    const now = "2026-12-18";
    expect(comparisonRange(periodContaining("month", "2026-11-01"), now)).toMatchObject({ start: "2026-10-01", end: "2026-10-31", mode: "previous" });
    expect(comparisonRange(periodContaining("month", now), now)).toMatchObject({ start: "2026-11-01", end: "2026-11-18", mode: "sameDays" });
    // March 31 compares with all of February
    expect(comparisonRange(periodContaining("month", "2026-03-31"), "2026-03-31")).toMatchObject({ start: "2026-02-01", end: "2026-02-28" });
    expect(comparisonRange(customPeriod("2026-11-05", "2026-11-10"), now)).toMatchObject({ start: "2026-10-30", end: "2026-11-04", mode: "daysBefore", days: 6 });
  });

  it.each([
    ["2026-11-05", "2026-11-10", "day"],
    ["2026-01-01", "2026-03-31", "week"],
    ["2026-01-01", "2026-07-02", "month"],
  ] as const)("uses bars per %s ~ %s of %s", (from, to, kind) => {
    expect(barKindOf(customPeriod(from, to))).toBe(kind);
  });
});

describe("completionDay", () => {
  const task = (line: string) => parseMarkdown(line, "x:")[0];
  it.each([
    ["- [x] a ✅ 2026-12-04 📅 2026-12-01", "2026-12-04"],
    ["- [x] a 📅 2026-12-16", "2026-12-16"],
    ["- [x] a", null],
    ["- [-] a ❌ 2026-12-16", null],
    ["- [ ] a 📅 2026-12-16", null],
  ])("%s counts on %s", (line, day) => {
    expect(completionDay(task(line))).toBe(day);
  });
});

describe("buildYearReviewMarkdown", () => {
  it("summarizes the year in Chinese", () => {
    const md = buildYearReviewMarkdown(makeStore({ A: "- [x] a #x ✅ 2025-03-03\n- [x] b ✅ 2025-03-04" }), 2025, "2026-01-10");
    expect(md.split("\n").slice(0, 6)).toEqual([
      "## 年度回顾 · 2025",
      "",
      "- **完成**：2 项 | **活跃天数**：2 天 | **未完成**：0 项",
      "- **最长连续**：2 天（2025-03-03 ~ 2025-03-04）",
      "- **最佳一天**：2025-03-03（完成 1 项）",
      "- **最忙月份**：2025年3月（完成 2 项）",
    ]);
  });
});

describe("streak helpers", () => {
  const rules = (days: string[], extra: Partial<StreakRules> = {}): StreakRules => {
    const set = new Set(days);
    return { counts: (d) => set.has(d), isRest: () => false, bridge: false, earliest: [...days].sort()[0] ?? null, ...extra };
  };

  it("skips today while it does not count", () => {
    expect(streakFrom("2026-12-18", rules(["2026-12-16", "2026-12-17"])).streak).toBe(2);
  });

  it("ends at the first day that neither counts nor rests", () => {
    expect(streakFrom("2026-12-18", rules(["2026-12-14", "2026-12-16", "2026-12-17", "2026-12-18"])).streak).toBe(3);
  });

  it("bridges the missed day nearest to the start in each week and reports it", () => {
    const r = streakFrom("2026-12-18", rules(["2026-12-14", "2026-12-15", "2026-12-17", "2026-12-18"], { bridge: true }));
    expect(r).toEqual({ streak: 4, bridgedThisWeek: true, bridgeUsedThisWeek: true });
  });

  it("does not name a bridged day that no counting day precedes", () => {
    const r = streakFrom("2026-12-18", rules(["2026-12-18"], { bridge: true, earliest: "2026-12-01" }));
    expect(r).toEqual({ streak: 1, bridgedThisWeek: false, bridgeUsedThisWeek: true });
  });

  it("stops at the earliest counting day when every day rests", () => {
    expect(streakFrom("2026-12-18", rules(["2026-12-01", "2026-12-10"], { isRest: () => true })).streak).toBe(2);
  });

  it("has no streak without counting days", () => {
    expect(streakFrom("2026-12-18", rules([])).streak).toBe(0);
  });

  it("finds the longest streak among past runs", () => {
    const days = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-20", "2026-12-18"];
    expect(longestStreak(days, "2026-12-18", rules(days))).toBe(3);
  });

  it("counts completions per day without day-off tasks", () => {
    const s = makeStore({ A: "- [x] a ✅ 2026-12-18\n- [x] b ✅ 2026-12-18\n  - [x] sub ✅ 2026-12-18\n- [x] Sick #off 📅 2026-12-18 ✅ 2026-12-18" }, "off");
    expect([...completionsByDay(s)]).toEqual([["2026-12-18", 2]]);
  });
});
