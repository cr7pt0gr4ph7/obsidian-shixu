// @vitest-environment jsdom
// UI tests for openspec/specs/statistics-and-reports/spec.md
import { describe, expect, it, vi } from "vitest";
import type { TaskContext } from "@quiet-tasks/task-views/contexts";
import type { ViewFilter } from "#obsidian-plugin/view/filters";
import type { Harness } from "./harness";
import { css, settle, setup, text } from "./harness";
import { WORK } from "./helpers";

const STATS = { defaultSection: "stats" as const };
const kpi = (h: Harness, label: string) => h.$$(".qx-kpi-card").find((c) => text(c.querySelector(".qx-kpi-label")) === label)!;
const kpiVal = (h: Harness, label: string) => text(kpi(h, label).querySelector(".qx-kpi-val"));
const kpiSub = (h: Harness, label: string) => text(kpi(h, label).querySelector(".qx-kpi-sub"));
const card = (h: Harness, title: string) => h.$$(".qx-stats-card").find((c) => text(c.querySelector(".qx-stats-card-title")).startsWith(title))!;
// Friday 2026-12-18, the "now" of most of the newer scenarios
const FRI = { now: "2026-12-18T10:00" };
/** Lines of `n` tasks completed on `date` */
const done = (n: number, date: string, prefix = "t") => Array.from({ length: n }, (_, i) => `- [x] ${prefix}${i} ✅ ${date}`);
const lines = (...groups: (string | string[])[]) => groups.flat().join("\n");
/** Columns of the chart, empty slots included */
const bars = (h: Harness) => h.$$(".qx-bar-col");
/** Bars of the chart without the empty slots */
const realBars = (h: Harness) => h.$$(".qx-bar-col:not(.is-empty)");
const bar = (h: Harness, start: string) => h.$(`.qx-bar-col[data-start="${start}"]`)!;
const barCounts = (h: Harness) => bars(h).map((c) => text(c.querySelector(".qx-bar-val")));
const cell = (h: Harness, date: string) => h.$(`.qx-yhm-cell[data-date="${date}"]`)!;
const valueLine = (h: Harness) => text(h.$(".qx-chart-value"));
const periodLabel = (h: Harness) => text(h.$(".qx-period-label"));
const summary = (h: Harness) => text(h.$(".qx-period-done"));
const chooseKind = (h: Harness, label: string) => h.click(h.byText(".qx-period-kinds .qx-seg-btn", label));
const setRange = async (h: Harness, from: string, to: string) => {
  await h.change(h.$(".qx-period-from") as HTMLInputElement, from);
  await h.change(h.$(".qx-period-to") as HTMLInputElement, to);
};
const previousToggle = (h: Harness) => h.$(".qx-period-toggle input") as HTMLInputElement;
const repeatingSwitch = (h: Harness) => h.$(".qx-stats-switch input") as HTMLInputElement;
const tab = (h: Harness, label: string) => h.byText(".qx-stats-tabs .qx-seg-btn", label);
const listRow = (h: Harness, name: string) => h.$$(".qx-completed-by .qx-list-stat-row").find((r) => text(r.querySelector(".qx-list-stat-name")) === name)!;
const tagRow = (h: Harness, tag: string) => h.$(`.qx-tag-rows .qx-count-row[data-tag="${tag}"]`)!;
const countRows = (h: Harness, sel: string) => h.$$(`${sel} .qx-count-row`).map((r) => `${text(r.querySelector(".qx-count-name"))}: ${text(r.querySelector(".qx-count-val"))}`);
const tagRows = (h: Harness) => countRows(h, ".qx-tag-rows");
const HOME: TaskContext = { name: "Home", tags: [{ tag: "home", includeSubtags: true }], color: "green", icon: "home" };
const tabs = (h: Harness) => h.$$(".qx-stats-tabs .qx-seg-btn").map(text);
const contextRow = (h: Harness, name: string) => h.$$(".qx-context-rows .qx-count-row").find((r) => text(r.querySelector(".qx-list-stat-name")) === name)!;
const contextRows = (h: Harness) => h.$$(".qx-context-rows .qx-count-row").map((r) => `${text(r.querySelector(".qx-list-stat-name"))}: ${text(r.querySelector(".qx-count-val"))}`);
const weekdayRows = (h: Harness) => countRows(h, ".qx-weekday-rows");
const logTitles = (h: Harness) => h.$$(".qx-done-log-title").map(text);
const logDays = (h: Harness) => h.$$(".qx-done-log-date").map(text);
const setFilters = async (h: Harness, ...filters: ViewFilter[]) => {
  h.ctx.filters = filters;
  await settle();
};

describe("statistics and reports", () => {
  describe("header", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics header#Copy the weekly report]]
    it("copies the weekly report and confirms it", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01" }, settings: STATS });
      await h.click(h.button("Copy weekly report"));
      expect(h.clipboard.text.split("\n")[0]).toBe("## Weekly report · 2026-11-30 ~ 2026-12-06");
      expect(h.notices.at(-1)).toBe("Weekly report copied to clipboard");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics header]]
    it("shows the date, the 30-day average and the total, and copies the daily report", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01\n- [x] b ✅ 2026-11-20\n- [x] old ✅ 2025-01-01\n  - [x] sub ✅ 2026-12-01" }, settings: STATS });
      expect(text(h.$(".qx-stats-sub"))).toBe("2026-12-05 Sat · 0.1 per day (last 30 days) · 3 done in total");
      await h.click(h.button("Copy daily report"));
      expect(h.clipboard.text.split("\n")[0]).toBe("## Daily report · 2026-12-05 Sat");
      expect(h.notices.at(-1)).toBe("Daily report copied to clipboard");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics header#Header figures]]
    it("reads the date, 1.5 per day over the last 30 days and 200 done in total", async () => {
      // 45 completions from 2026-11-19 to 2026-12-18, 155 before
      const h = await setup({
        ...FRI,
        files: { Home: lines(done(30, "2026-12-18", "a"), done(15, "2026-11-19", "b"), done(5, "2026-11-18", "c"), done(150, "2025-01-01", "d")) },
        settings: STATS,
      });
      expect(text(h.$(".qx-stats-sub"))).toBe("2026-12-18 Fri · 1.5 per day (last 30 days) · 200 done in total");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics header#Copy the daily report from Statistics]]
    it("copies the daily report from Statistics with the notice \"Daily report copied to clipboard\"", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-05" }, settings: STATS });
      await h.click(h.button("Copy daily report"));
      expect(h.clipboard.text.split("\n")[0]).toBe("## Daily report · 2026-12-05 Sat");
      expect(h.clipboard.text).toContain("- [x] [Home] a");
      expect(h.notices.at(-1)).toBe("Daily report copied to clipboard");
    });
  });

  describe("KPI cards", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#KPI cards#Completion rate]]
    it("shows 1 done today and a rate of 25%", async () => {
      const h = await setup({
        files: { Home: "- [x] done ✅ 2026-12-05\n- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-03\n- [ ] c 📅 2026-12-01\n- [ ] later 📅 2026-12-09\n- [ ] undated" },
        settings: { ...STATS, autoPostpone: false },
      });
      expect(kpiVal(h, "Done today")).toBe("1");
      expect(kpiSub(h, "Done today")).toBe("25% done · 3 left");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#KPI cards]]
    it("compares this week with last week, or shows the 30-day figures when last week had none", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-11-30\n- [x] b ✅ 2026-12-04\n- [x] c ✅ 2026-12-05\n- [x] last ✅ 2026-11-25" }, settings: STATS });
      expect(kpiVal(h, "Done this week")).toBe("3");
      expect(kpiSub(h, "Done this week")).toBe("+2 vs last week · 4 in 30 days");

      const n = await setup({ files: { Home: "- [x] a ✅ 2026-12-01\n- [x] old ✅ 2026-11-10" }, settings: STATS });
      expect(kpiVal(n, "Done this week")).toBe("1");
      expect(kpiSub(n, "Done this week")).toBe("2 done in 30 days · 0.1 per day");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#KPI cards#Still open]]
    it("reads \"25% done · 3 left\" with 1 done today and 3 open tasks dated today or earlier", async () => {
      const h = await setup({
        files: { Home: "- [x] done ✅ 2026-12-05\n- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-04\n- [ ] c 📅 2026-11-30\n- [ ] later 📅 2026-12-06\n- [ ] undated" },
        settings: { ...STATS, autoPostpone: false },
      });
      expect(kpiSub(h, "Done today")).toBe("25% done · 3 left");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#KPI cards#Compared with last week]]
    it("shows 6 done this week and \"+2 vs last week · 20 in 30 days\"", async () => {
      const h = await setup({
        ...FRI,
        files: { Home: lines(done(3, "2026-12-14", "w"), done(3, "2026-12-18", "x"), done(2, "2026-12-07", "l"), done(2, "2026-12-13", "m"), done(10, "2026-11-19", "o"), done(3, "2026-11-18", "z")) },
        settings: STATS,
      });
      expect(kpiVal(h, "Done this week")).toBe("6");
      expect(kpiSub(h, "Done this week")).toBe("+2 vs last week · 20 in 30 days");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#KPI cards#Same as last week]]
    it("reads \"Same as last week · 20 in 30 days\" with 4 done this week and last week", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(4, "2026-12-16", "w"), done(4, "2026-12-10", "l"), done(12, "2026-11-25", "o")) }, settings: STATS });
      expect(kpiVal(h, "Done this week")).toBe("4");
      expect(kpiSub(h, "Done this week")).toBe("Same as last week · 20 in 30 days");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#KPI cards#Nothing last week]]
    it("shows 3 done this week and the 30-day total and average when last week had none", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(3, "2026-12-15", "w"), done(12, "2026-12-01", "o")) }, settings: STATS });
      expect(kpiVal(h, "Done this week")).toBe("3");
      expect(kpiSub(h, "Done this week")).toBe("15 done in 30 days · 0.5 per day");
    });
  });

  describe("streak and open tasks cards", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Streak continues before today's first completion]]
    it("shows a 4-day streak when nothing is completed yet today", async () => {
      const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
      const h = await setup({ files: { Home: days.map((d) => `- [x] t ${d} ✅ ${d}`).join("\n") + "\n- [x] gap ✅ 2026-11-29" }, settings: STATS });
      expect(kpiVal(h, "Streak")).toBe("4 days");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards]]
    it("counts today's completions into the streak and shows open and postponed counts", async () => {
      const h = await setup({
        files: { Home: "- [x] a ✅ 2026-12-05\n- [x] b ✅ 2026-12-04\n- [ ] o1 📅 2026-12-02\n- [ ] o2 [postponed::1]\n- [ ] o3" },
        settings: { ...STATS, autoPostpone: false },
      });
      expect(kpiVal(h, "Streak")).toBe("2 days");
      expect(kpiVal(h, "Open tasks")).toBe("3");
      expect(kpiSub(h, "Open tasks")).toBe("2 postponed");

      const e = await setup({ files: { Home: "- [ ] o" }, settings: STATS });
      expect(kpiVal(e, "Streak")).toBe("0 days");
      expect(kpiSub(e, "Streak")).toBe("Complete a task today to start one");
      expect(kpiSub(e, "Open tasks")).toBe("On schedule, no backlog");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Streak including today]]
    it("counts today and the 2 days before as a 3-day streak", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(1, "2026-12-18", "a"), done(1, "2026-12-17", "b"), done(1, "2026-12-16", "c"), done(1, "2026-12-14", "d")) }, settings: STATS });
      expect(kpiVal(h, "Streak")).toBe("3 days");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#No streak]]
    it("shows 0 days and an invitation when nothing was completed today or yesterday", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(1, "2026-12-16", "a"), done(1, "2026-12-15", "b")) }, settings: STATS });
      expect(kpiVal(h, "Streak")).toBe("0 days");
      expect(kpiSub(h, "Streak")).toBe("Complete a task today to start one");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Open tasks card]]
    it("shows 10 open top-level tasks and \"3 postponed\" for 2 postponed and 1 overdue", async () => {
      const h = await setup({
        ...FRI,
        files: {
          Home: lines(
            "- [ ] p1 📅 2026-12-18 [postponed::1]",
            "- [ ] p2 [postponed::2]",
            "- [ ] late 📅 2026-12-17",
            "  - [ ] open subtask",
            Array.from({ length: 7 }, (_, i) => `- [ ] o${i}`),
            "- [x] closed ✅ 2026-12-01"
          ),
        },
        settings: { ...STATS, autoPostpone: false },
      });
      expect(kpiVal(h, "Open tasks")).toBe("10");
      expect(kpiSub(h, "Open tasks")).toBe("3 postponed");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#No backlog]]
    it("reads \"On schedule, no backlog\" when no open task is postponed or overdue", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-20\n- [ ] c\n- [x] old 📅 2026-12-01 ✅ 2026-12-02" }, settings: { ...STATS, autoPostpone: false } });
      expect(kpiVal(h, "Open tasks")).toBe("3");
      expect(kpiSub(h, "Open tasks")).toBe("On schedule, no backlog");
    });
  });

  describe("trend chart", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Month]]
    it("shows 18 bars for December 1 to 18, the last highlighted, 13 empty slots and the labels of the month", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      expect(realBars(h)).toHaveLength(18);
      expect(realBars(h).map((b) => b.classList.contains("is-today"))).toEqual([...Array(17).fill(false), true]);
      expect(h.$$(".qx-bar-col.is-empty")).toHaveLength(13);
      expect(bars(h).map((c) => text(c.querySelector(".qx-bar-lbl"))).filter(Boolean)).toEqual(["1", "5", "10", "15", "20", "25", "30", "31"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Week]]
    it("shows the bars Mon to Fri with Friday highlighted and empty slots for Sat and Sun", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Week");
      expect(bars(h).map((c) => text(c.querySelector(".qx-bar-lbl")))).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
      expect(realBars(h)).toHaveLength(5);
      expect(realBars(h).at(-1)!.classList).toContain("is-today");
      expect(h.$$(".qx-bar-col.is-empty").map((c) => text(c.querySelector(".qx-bar-lbl")))).toEqual(["Sat", "Sun"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Quarter]]
    it("shows 14 weekly bars for Q3 2026, cut at the ends of the quarter", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Quarter");
      await h.click(h.$(".qx-period-prev")!);
      expect(periodLabel(h)).toBe("Q3 2026");
      expect(realBars(h)).toHaveLength(14);
      expect(realBars(h)[0].getAttribute("aria-label")).toBe("2026-07-01 ~ 2026-07-05: 0 done");
      expect(realBars(h).at(-1)!.getAttribute("aria-label")).toBe("2026-09-28 ~ 2026-09-30: 0 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Custom range]]
    it("shows daily, weekly or monthly bars for a custom range by its length", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Custom");
      await setRange(h, "2026-11-05", "2026-11-10");
      expect(realBars(h)).toHaveLength(6);
      expect(realBars(h)[0].getAttribute("aria-label")).toBe("2026-11-05: 0 done");
      await setRange(h, "2026-01-01", "2026-03-31");
      expect(realBars(h)[0].getAttribute("aria-label")).toBe("2026-01-01 ~ 2026-01-04: 0 done");
      expect(realBars(h)).toHaveLength(14);
      await setRange(h, "2025-01-01", "2026-11-30");
      expect(realBars(h)).toHaveLength(23);
      expect(realBars(h)[0].getAttribute("aria-label")).toBe("Jan 2025: 0 done");
      expect(realBars(h).at(-1)!.getAttribute("aria-label")).toBe("Nov 2026: 0 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Tooltip and counts]]
    it("gives the bar of 2026-12-16 the tooltip \"2026-12-16: 2 done\" and shows 2 above it", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(2, "2026-12-16")) }, settings: STATS });
      await chooseKind(h, "Week");
      expect(bar(h, "2026-12-16").getAttribute("aria-label")).toBe("2026-12-16: 2 done");
      expect(text(bar(h, "2026-12-16").querySelector(".qx-bar-val"))).toBe("2");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Tooltip of a week]]
    it("gives the bar of the week from 2026-10-05 the tooltip \"2026-10-05 ~ 2026-10-11: 12 done\"", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(6, "2026-10-05", "a"), done(6, "2026-10-11", "b"), done(3, "2026-10-12", "c")) }, settings: STATS });
      await chooseKind(h, "Quarter");
      expect(bar(h, "2026-10-05").getAttribute("aria-label")).toBe("2026-10-05 ~ 2026-10-11: 12 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Counts with many bars]]
    it("shows the count of a day with 10 completions but not of a day with 2 in November", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(10, "2026-11-10", "a"), done(2, "2026-11-25", "b")) }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      expect(text(bar(h, "2026-11-10").querySelector(".qx-bar-val"))).toBe("10");
      expect(text(bar(h, "2026-11-25").querySelector(".qx-bar-val"))).toBe("");
      expect(barCounts(h).filter(Boolean)).toEqual(["10"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Tap a bar]]
    it("shows the tapped bar's text in the line under the chart", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(2, "2026-12-16")) }, settings: STATS, coarse: true });
      await chooseKind(h, "Week");
      expect(valueLine(h)).toBe("");
      await h.click(bar(h, "2026-12-16"));
      expect(valueLine(h)).toBe("2026-12-16: 2 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart]]
    it("highlights the current week of a quarter and leaves weeks after today as empty slots", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(3, "2026-12-15")) }, settings: STATS });
      await chooseKind(h, "Quarter");
      expect(h.$$(".qx-bar-col.is-today").map((b) => b.dataset.start)).toEqual(["2026-12-14"]);
      expect(h.$$(".qx-bar-col.is-empty")).toHaveLength(2);
      expect(text(bar(h, "2026-12-14").querySelector(".qx-bar-val"))).toBe("3");
    });
  });

  describe("quadrant distribution and list progress", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#List progress]]
    it("puts the progress bar of a list with 3 open tasks and 1 completion in the period at 25%", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [x] d ✅ 2026-12-01\n- [x] old ✅ 2025-01-01" }, settings: STATS });
      const row = listRow(h, "Home");
      expect((row.querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("25%");
      expect(text(row.querySelector(".qx-list-stat-meta"))).toBe("3 open · 1 done in this period · 2 total");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]]
    it("shows open tasks per quadrant with percentages, and the lists in the tab Lists of Completed by", async () => {
      const h = await setup({
        files: { Home: "- [ ] q1 [important::yes] [urgent::yes]\n- [ ] q2 [important::yes]\n- [ ] q4a\n- [ ] q4b\n- [x] done [important::yes] ✅ 2026-12-01", Old: "- [x] ancient ✅ 2025-01-01" },
        settings: STATS,
      });
      expect(h.$$(".qx-quad-stat-row").map((r) => `${text(r.querySelector(".qx-quad-stat-name"))}: ${text(r.querySelector(".qx-quad-stat-val"))}`)).toEqual([
        "Ⅰ Important & urgent: 1 (25%)",
        "Ⅱ Important, not urgent: 1 (25%)",
        "Ⅲ Urgent, not important: 0 (0%)",
        "Ⅳ Neither important nor urgent: 2 (50%)",
      ]);
      expect(h.byText(".qx-stats-tabs .qx-seg-btn", "Lists").classList).toContain("is-on");
      expect(h.$$(".qx-completed-by .qx-list-stat-name").map(text)).toEqual(["Home", "Old"]);
      expect((listRow(h, "Old").querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("100%");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#Quadrant distribution]]
    it("shows a stacked bar and the counts 1 (25%), 1 (25%), 0 (0%) and 2 (50%)", async () => {
      const h = await setup({ files: { Home: "- [ ] q1 [important::yes] [urgent::yes]\n- [ ] q2 [important::yes]\n- [ ] n1\n- [ ] n2" }, settings: STATS });
      const c = card(h, "Open tasks by quadrant");
      expect([...c.querySelectorAll(".qx-quad-stat-val")].map(text)).toEqual(["1 (25%)", "1 (25%)", "0 (0%)", "2 (50%)"]);
      const segs = [...c.querySelectorAll<HTMLElement>(".qx-stack-seg")];
      expect(segs.map((s) => s.style.width).filter((w) => w && w !== "0%")).toEqual(["25%", "25%", "50%"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#List row]]
    it("shows the icon of Work, a bar at 25% and \"3 open · 1 done in this period · 5 total\"", async () => {
      const h = await setup({
        files: { Work: lines("- [ ] a", "- [ ] b", "- [ ] c", done(1, "2026-12-01", "r"), done(4, "2025-06-01", "o")) },
        settings: { ...STATS, listIcons: { Work: "briefcase" } },
      });
      const row = listRow(h, "Work");
      expect(row.querySelector(".qx-list-ic")!.getAttribute("data-icon")).toBe("briefcase");
      expect((row.querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("25%");
      expect(text(row.querySelector(".qx-list-stat-meta"))).toBe("3 open · 1 done in this period · 5 total");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#Only completed tasks outside the period]]
    it("puts the progress bar of a list with only completions before the period at 100%", async () => {
      const h = await setup({ files: { Old: lines(done(2, "2026-10-01")) }, settings: STATS });
      const row = listRow(h, "Old");
      expect((row.querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("100%");
      expect(text(row.querySelector(".qx-list-stat-meta"))).toBe("0 open · 0 done in this period · 2 total");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#Follows the period]]
    it("puts the bar at 50% for November with 3 open tasks and 3 completions in November", async () => {
      const h = await setup({ ...FRI, files: { Home: lines("- [ ] a", "- [ ] b", "- [ ] c", done(1, "2026-12-02", "d"), done(3, "2026-11-12", "n")) }, settings: STATS });
      expect((listRow(h, "Home").querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("25%");
      await h.click(h.$(".qx-period-prev")!);
      expect((listRow(h, "Home").querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("50%");
    });
  });

  describe("completed log", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Completed log#Empty period]]
    it("says that nothing was completed in this period", async () => {
      const h = await setup({ files: { Home: "- [x] last month ✅ 2026-11-29" }, settings: STATS });
      expect(text(card(h, "Completed tasks"))).toContain("Nothing completed in this period");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed log]]
    it("lists the period's completions by day, newest first, with checks in the list's color", async () => {
      const h = await setup({
        files: { Home: "- [x] mon ✅ 2026-11-30\n- [x] fri ✅ 2026-12-04", Work: "- [x] fri2 ✅ 2026-12-04" },
        settings: { ...STATS, listColors: { Home: "blue", Work: "green" } },
      });
      expect(logDays(h)).toEqual(["12-04 Fri"]);
      await chooseKind(h, "Week");
      const days = h.$$(".qx-done-log-day");
      expect(days.map((d) => text(d.querySelector(".qx-done-log-date")))).toEqual(["12-04 Fri", "11-30 Mon"]);
      const fri2 = [...days[0].querySelectorAll(".qx-done-log-row")].find((r) => text(r.querySelector(".qx-done-log-title")) === "fri2")!;
      expect(fri2.querySelector(".qx-done-log-check")!.classList).toContain("c-green");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed log#Grouped by day]]
    it("lists 12-17 with its two tasks first, then 12-15, with checks in the lists' colors", async () => {
      const h = await setup({
        ...FRI,
        files: { Work: "- [x] review ✅ 2026-12-15", Home: "- [x] shop ✅ 2026-12-17\n- [x] cook ✅ 2026-12-17\n- [x] last week ✅ 2026-12-13" },
        settings: { ...STATS, listColors: { Work: "red", Home: "blue" } },
      });
      await chooseKind(h, "Week");
      const days = h.$$(".qx-done-log-day");
      expect(days.map((d) => text(d.querySelector(".qx-done-log-date")))).toEqual(["12-17 Thu", "12-15 Tue"]);
      expect([...days[0].querySelectorAll(".qx-done-log-title")].map(text).sort()).toEqual(["cook", "shop"]);
      expect([...days[1].querySelectorAll(".qx-done-log-title")].map(text)).toEqual(["review"]);
      for (const check of days[0].querySelectorAll(".qx-done-log-check")) {
        expect(text(check)).toBe("✓");
        expect(check.classList).toContain("c-blue");
      }
      expect(days[1].querySelector(".qx-done-log-check")!.classList).toContain("c-red");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed log#Past month]]
    it("lists a task completed on 2026-11-03 under 11-03 when November is shown", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] nov ✅ 2026-11-03" }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      expect(logDays(h)).toEqual(["11-03 Tue"]);
      expect(logTitles(h)).toEqual(["nov"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed log#Show more]]
    it("lists the 50 newest of 120 tasks and adds 50 per click on \"Show 50 more\"", async () => {
      const files = lines(...Array.from({ length: 12 }, (_, i) => done(10, `2026-12-${String(i + 1).padStart(2, "0")}`, `d${i + 1}-`)));
      const h = await setup({ ...FRI, files: { Home: files }, settings: STATS });
      expect(logTitles(h)).toHaveLength(50);
      expect(logDays(h)[0]).toBe("12-12 Sat");
      await h.click(h.button("Show 50 more"));
      expect(logTitles(h)).toHaveLength(100);
      await h.click(h.button("Show 50 more"));
      expect(logTitles(h)).toHaveLength(120);
      expect(h.queryByText("button", "Show 50 more")).toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed log#Year labels]]
    it("labels the day \"2026-03-03 Tue\" when the year is shown", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a ✅ 2026-03-03" }, settings: STATS });
      await chooseKind(h, "Year");
      expect(logDays(h)).toEqual(["2026-03-03 Tue"]);
    });
  });

  describe("statistics period", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#Current month by default]]
    it("shows the current month with › disabled when first shown", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      expect(h.byText(".qx-period-kinds .qx-seg-btn", "Month").classList).toContain("is-on");
      expect(periodLabel(h)).toBe("Dec 2026");
      expect((h.$(".qx-period-next") as HTMLButtonElement).disabled).toBe(true);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#Previous month]]
    it("goes to November with ‹ and back with \"This month\"", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await h.click(h.button("‹"));
      expect(periodLabel(h)).toBe("Nov 2026");
      expect((h.$(".qx-period-next") as HTMLButtonElement).disabled).toBe(false);
      expect(bars(h)).toHaveLength(30);
      expect(h.$$(".qx-bar-col.is-empty")).toHaveLength(0);
      await h.click(h.button("This month"));
      expect(periodLabel(h)).toBe("Dec 2026");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#Period labels]]
    it("labels the week, the quarter and the year", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Week");
      expect(periodLabel(h)).toBe("2026-12-14 ~ 2026-12-20");
      await chooseKind(h, "Quarter");
      expect(periodLabel(h)).toBe("Q4 2026");
      await chooseKind(h, "Year");
      expect(periodLabel(h)).toBe("2026");
      expect(h.button("This year")).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#Another kind of period from a past period]]
    it("shows January 2025 after choosing Month while the year 2025 is shown", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Year");
      await h.click(h.$(".qx-period-prev")!);
      expect(periodLabel(h)).toBe("2025");
      await chooseKind(h, "Month");
      expect(periodLabel(h)).toBe("Jan 2025");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#Custom range]]
    it("fills From and To with the shown month and swaps them when From is later", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      await chooseKind(h, "Custom");
      expect((h.$(".qx-period-from") as HTMLInputElement).value).toBe("2026-11-01");
      expect((h.$(".qx-period-to") as HTMLInputElement).value).toBe("2026-11-30");
      expect(h.$(".qx-period-prev")).toBeNull();
      expect(h.$(".qx-period-next")).toBeNull();
      await setRange(h, "2026-11-10", "2026-11-05");
      expect(h.ctx.statsShownPeriod()).toEqual({ kind: "custom", start: "2026-11-05", end: "2026-11-10" });
      expect((h.$(".qx-period-from") as HTMLInputElement).value).toBe("2026-11-05");
      expect((h.$(".qx-period-to") as HTMLInputElement).value).toBe("2026-11-10");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#KPI cards do not follow the period]]
    it("keeps \"Done today\" at 2 while November is shown", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(2, "2026-12-18")) }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      expect(periodLabel(h)).toBe("Nov 2026");
      expect(kpiVal(h, "Done today")).toBe("2");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period#Period kept for the session]]
    it("keeps the previous quarter when switching boards, and shows the current month after reopening the view", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Quarter");
      await h.click(h.$(".qx-period-prev")!);
      await h.click(h.railItem("All"));
      await h.click(h.railItem("Statistics"));
      expect(periodLabel(h)).toBe("Q3 2026");
      await h.closeView();
      await h.openView();
      if (!h.$(".qx-stats")) await h.click(h.railItem("Statistics"));
      expect(periodLabel(h)).toBe("Dec 2026");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics period]]
    it("applies the period to the summary, the chart, Completed by and the log, but not to the KPI cards", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] dec #a ✅ 2026-12-02\n- [x] nov #b ✅ 2026-11-12" }, settings: STATS });
      expect(summary(h)).toBe("1 done · same as the same days of the previous month");
      await h.click(h.$(".qx-period-prev")!);
      expect(summary(h)).toBe("1 done");
      expect(logTitles(h)).toEqual(["nov"]);
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toEqual(["#b: 1"]);
      expect(kpiVal(h, "Done this week")).toBe("0");
      expect(text(h.$(".qx-stats-sub"))).toContain("2 done in total");
    });
  });

  describe("period summary", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Period summary#Past period]]
    it("reads \"40 done · +8 vs previous month\" for November", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(40, "2026-11-12", "n"), done(32, "2026-10-12", "o")) }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      expect(summary(h)).toBe("40 done · +8 vs previous month");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Period summary#Running period]]
    it("compares a running month with the same days of the month before", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(20, "2026-12-10", "d"), done(23, "2026-11-18", "n"), done(17, "2026-11-19", "m")) }, settings: STATS });
      expect(summary(h)).toBe("20 done · -3 vs the same days of the previous month");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Period summary#Same count]]
    it("reads \"12 done · same as previous week\"", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(12, "2026-12-02", "w"), done(12, "2026-11-23", "p")) }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(h.$(".qx-period-prev")!);
      await h.click(h.$(".qx-period-prev")!);
      expect(periodLabel(h)).toBe("2026-11-30 ~ 2026-12-06");
      expect(summary(h)).toBe("12 done · same as previous week");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Period summary#Custom range]]
    it("compares a custom range with the same number of days before it", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(9, "2026-11-07", "c"), done(3, "2026-10-30", "b"), done(2, "2026-11-04", "e"), done(4, "2026-10-29", "x")) }, settings: STATS });
      await chooseKind(h, "Custom");
      await setRange(h, "2026-11-05", "2026-11-10");
      expect(summary(h)).toBe("9 done · +4 vs the 6 days before");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Period summary#Nothing before the period]]
    it("leaves out the comparison when nothing was completed before the period", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(40, "2026-11-03")) }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      expect(summary(h)).toBe("40 done");
    });
  });

  describe("previous period in the chart", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Previous period in the chart#Young month filled up]]
    it("fills a young December with the grayed bars of November", async () => {
      const h = await setup({ now: "2026-12-03T10:00", files: { Home: "" }, settings: STATS });
      await h.toggle(previousToggle(h));
      expect(bars(h)).toHaveLength(31);
      expect(h.$$(".qx-bar-col.is-empty")).toHaveLength(0);
      expect(bars(h)[0].dataset.start).toBe("2026-11-03");
      expect(bars(h).at(-1)!.dataset.start).toBe("2026-12-03");
      expect(bars(h).map((b) => b.classList.contains("is-previous"))).toEqual([...Array(28).fill(true), false, false, false]);
      expect(bars(h).at(-1)!.classList).toContain("is-today");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Previous period in the chart#Off by default]]
    it("shows December 1 to 3 followed by 28 empty slots by default", async () => {
      const h = await setup({ now: "2026-12-03T10:00", files: { Home: "" }, settings: STATS });
      expect(previousToggle(h).checked).toBe(false);
      expect(realBars(h).map((b) => b.dataset.start)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
      expect(h.$$(".qx-bar-col.is-empty")).toHaveLength(28);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Previous period in the chart#Disabled for a past period]]
    it("disables the toggle for November and shows its 30 days", async () => {
      const h = await setup({ now: "2026-12-03T10:00", files: { Home: "" }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      expect(previousToggle(h).disabled).toBe(true);
      expect(realBars(h)).toHaveLength(30);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Previous period in the chart]]
    it("fills a running quarter with the grayed weeks of the quarter before", async () => {
      const h = await setup({ now: "2026-10-14T10:00", files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Quarter");
      await h.toggle(previousToggle(h));
      expect(bars(h)).toHaveLength(14);
      expect(bars(h).at(-1)!.dataset.start).toBe("2026-10-12");
      expect(h.$$(".qx-bar-col.is-previous")).toHaveLength(11);
      expect(h.$$(".qx-bar-col.is-previous").at(-1)!.dataset.start).toBe("2026-09-28");
    });
  });

  describe("year heatmap", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Months layout by default]]
    it("shows 12 rows of days at 360 pixels without sideways scrolling", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS, width: 360 });
      await chooseKind(h, "Year");
      const rows = h.$$(".qx-yhm-months .qx-yhm-row:not(.qx-yhm-head)");
      expect(rows).toHaveLength(12);
      expect(rows[0].querySelectorAll(".qx-yhm-cell")).toHaveLength(31);
      expect(rows[1].querySelectorAll(".qx-yhm-cell")).toHaveLength(28);
      expect(h.$(".qx-yhm-scroll")).toBeNull();
      expect(h.$$(".qx-yhm-head .qx-yhm-daynum").map(text).slice(0, 3)).toEqual(["1", "2", "3"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Levels and tooltip]]
    it("shades days in the levels of My month and gives each a tooltip", async () => {
      const h = await setup({
        ...FRI,
        files: { Home: lines(done(1, "2026-03-01", "a"), done(2, "2026-03-02", "b"), done(4, "2026-03-04", "c"), done(6, "2026-03-05", "d")) },
        settings: STATS,
      });
      await chooseKind(h, "Year");
      const level = (d: string) => [...cell(h, d).classList].find((c) => /^hm-\d$/.test(c));
      expect(["01", "02", "03", "04", "05"].map((d) => level(`2026-03-${d}`))).toEqual(["hm-1", "hm-2", "hm-0", "hm-3", "hm-4"]);
      expect(cell(h, "2026-03-04").getAttribute("aria-label")).toBe("2026-03-04: 4 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Today and later days]]
    it("outlines today and draws the later days as empty outlines", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Year");
      expect(cell(h, "2026-12-18").classList).toContain("is-today");
      expect(h.$$(".qx-yhm-months .qx-yhm-cell.is-future").map((c) => c.dataset.date)).toEqual(
        Array.from({ length: 13 }, (_, i) => `2026-12-${19 + i}`)
      );
      expect(cell(h, "2026-12-19").tagName).not.toBe("BUTTON");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Weeks layout]]
    it("shows one column per week with Monday at the top, kept when switching boards", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Year");
      await h.click(h.byText(".qx-year-layout .qx-seg-btn", "Weeks"));
      const cols = h.$$(".qx-yhm-weeks .qx-yhm-col");
      expect(cols).toHaveLength(53);
      // The first column starts on Monday 2025-12-29: January 1, 2026 is its fourth cell
      expect(cols[0].querySelectorAll(".qx-yhm-cell")[3].getAttribute("data-date")).toBe("2026-01-01");
      expect(cols[1].querySelector(".qx-yhm-cell")!.getAttribute("data-date")).toBe("2026-01-05");
      expect(text(cols[0].querySelector(".qx-yhm-month"))).toBe("Jan");
      await h.click(h.railItem("All"));
      await h.click(h.railItem("Statistics"));
      expect(h.$(".qx-yhm-weeks")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Weeks layout on a phone]]
    it("scrolls the weeks sideways inside the card to the column of today", async () => {
      const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(320);
      const left = vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) {
        return Number(this.dataset.week ?? 0) * 13;
      });
      const offsetWidth = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(11);
      const scrolled: number[] = [];
      const scroll = vi.spyOn(Element.prototype, "scrollLeft", "set").mockImplementation((v: number) => void scrolled.push(v));
      try {
        const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS, width: 360 });
        await chooseKind(h, "Year");
        await h.click(h.byText(".qx-year-layout .qx-seg-btn", "Weeks"));
        const scroller = h.$(".qx-yhm-scroll")!;
        expect(scroller.contains(h.$('.qx-yhm-weeks [data-date="2026-12-18"]'))).toBe(true);
        expect(css(scroller).overflowX).toBe("auto");
        // Week 50 (from 2026-12-14) holds today: its right edge plus a margin ends at the card's right edge
        const col = h.$('.qx-yhm-col[data-week="50"]')!;
        expect(col.querySelector('[data-date="2026-12-18"]')).not.toBeNull();
        expect(scrolled.at(-1)).toBe(50 * 13 + 11 - 320 + 8);
      } finally {
        for (const spy of [width, left, offsetWidth, scroll]) spy.mockRestore();
      }
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Tap a day]]
    it("shows the tapped day's text under the heatmap", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(3, "2026-03-14")) }, settings: STATS, coarse: true });
      await chooseKind(h, "Year");
      await h.click(cell(h, "2026-03-14"));
      expect(valueLine(h)).toBe("2026-03-14: 3 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year heatmap#Active days]]
    it("reads \"4 done\" and \"2 active days\" for the year", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(3, "2026-03-03", "a"), done(1, "2026-03-10", "b")) }, settings: STATS });
      await chooseKind(h, "Year");
      expect(summary(h)).toBe("4 done");
      expect(text(h.$(".qx-period-active"))).toBe("2 active days");
      expect(text(h.$(".qx-yhm-legend"))).toBe("LessMore");
    });
  });

  describe("completed by tags and weekdays", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#Top tags]]
    it("counts a tag of a subtask for its task and sorts ties by name", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #y #x ✅ 2026-12-10\n- [x] b #x ✅ 2026-12-11\n- [x] c ✅ 2026-12-12\n  - [x] c1 #y ✅ 2026-12-12" }, settings: STATS });
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toEqual(["#x: 2", "#y: 2"]);
      expect(h.$$(".qx-tag-rows .qx-count-fill").map((f) => f.style.width)).toEqual(["100%", "100%"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#More than 8 tags]]
    it("lists 8 tags and \"and 3 more tags\" for 11 tags", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(Array.from({ length: 11 }, (_, i) => `- [x] t${i} #tag${String(i).padStart(2, "0")} ✅ 2026-12-10`)) }, settings: STATS });
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toHaveLength(8);
      expect(text(h.$(".qx-count-more"))).toBe("and 3 more tags");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#Nested tag]]
    it("counts a nested tag as it is written", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #work/client ✅ 2026-12-10" }, settings: STATS });
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toEqual(["#work/client: 1"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#Weekdays]]
    it("shows the completions per weekday with bars relative to the busiest day", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(3, "2026-12-14", "m"), done(1, "2026-12-17", "t")) }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(tab(h, "Weekdays"));
      expect(weekdayRows(h)).toEqual(["Mon: 3", "Tue: 0", "Wed: 0", "Thu: 1", "Fri: 0", "Sat: 0", "Sun: 0"]);
      expect(h.$$(".qx-weekday-rows .qx-count-fill").map((f) => f.style.width)).toEqual(["100%", "0%", "0%", "33%", "0%", "0%", "0%"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#Nothing completed]]
    it("reads \"Nothing completed in this period\" on Tags and Weekdays", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [ ] open #x" }, settings: STATS });
      for (const t of ["Tags", "Weekdays"]) {
        await h.click(tab(h, t));
        expect(text(h.$(".qx-completed-by .qx-empty"))).toBe("Nothing completed in this period");
      }
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by tags and weekdays#Tab kept for the session]]
    it("keeps the tab Weekdays when switching boards", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await h.click(tab(h, "Weekdays"));
      await h.click(h.railItem("All"));
      await h.click(h.railItem("Statistics"));
      expect(tab(h, "Weekdays").classList).toContain("is-on");
    });
  });

  describe("completed by contexts", () => {
    const CONTEXTS = { ...STATS, contexts: [HOME, WORK] };
    const APART = "- [x] a #work ✅ 2026-12-10\n- [x] b #work ✅ 2026-12-10\n- [x] c #home ✅ 2026-12-11\n- [x] d ✅ 2026-12-12";

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Completed tasks per context]]
    it("counts a task in each of its contexts, most first, then the tasks in none", async () => {
      const h = await setup({
        ...FRI,
        files: { Inbox: "- [x] a #work ✅ 2026-12-10\n- [x] b #work/client ✅ 2026-12-10\n- [x] c #home #work ✅ 2026-12-11\n- [x] d ✅ 2026-12-12\n  - [x] d1 #work ✅ 2026-12-12\n- [x] e ✅ 2026-12-12" },
        settings: CONTEXTS,
      });
      expect(tabs(h)).toEqual(["Lists", "Tags", "Contexts", "Weekdays"]);
      await h.click(tab(h, "Contexts"));
      expect(contextRows(h)).toEqual(["Work: 4", "Home: 1", "Unassigned: 1"]);
      expect(h.$$(".qx-context-rows .qx-count-fill").map((f) => f.style.width)).toEqual(["100%", "25%", "25%"]);
      expect(contextRow(h, "Work").querySelector(".qx-count-fill")!.classList).toContain("c-blue");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Context without completed tasks]]
    it("leaves out contexts without completed tasks", async () => {
      const h = await setup({ ...FRI, files: { Inbox: "- [x] a #work ✅ 2026-12-10\n- [ ] b #home" }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      expect(contextRows(h)).toEqual(["Work: 1"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#No contexts]]
    it("has no tab Contexts without contexts", async () => {
      const h = await setup({ ...FRI, files: { Inbox: APART }, settings: STATS });
      expect(tabs(h)).toEqual(["Lists", "Tags", "Weekdays"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Last context deleted]]
    it("shows Lists after the last context was deleted", async () => {
      const h = await setup({ ...FRI, files: { Inbox: APART }, settings: { ...STATS, contexts: [WORK] } });
      await h.click(tab(h, "Contexts"));
      h.ctx.store.getSettings().contexts = [];
      h.ctx.refresh();
      await settle();
      expect(tabs(h)).toEqual(["Lists", "Tags", "Weekdays"]);
      expect(tab(h, "Lists").classList).toContain("is-on");
      expect(listRow(h, "Inbox")).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Nothing completed by context]]
    it("reads \"Nothing completed in this period\" on Contexts", async () => {
      const h = await setup({ ...FRI, files: { Inbox: "- [ ] open #work" }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      expect(text(h.$(".qx-completed-by .qx-empty"))).toBe("Nothing completed in this period");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Choose a context from its row]]
    it("chooses a context by its row and clears it by a second click", async () => {
      const h = await setup({ ...FRI, files: { Inbox: APART }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      await h.click(contextRow(h, "Work"));
      expect(h.ctx.chosenContexts()).toEqual([{ kind: "context", name: "Work", negated: false }]);
      expect(h.$('.qx-rail-contexts [data-rail-key="contexts:Work"]')!.classList).toContain("is-active");
      expect(summary(h)).toBe("2 done");
      expect(contextRows(h)).toEqual(["Work: 2"]);
      expect(contextRow(h, "Work").classList).toContain("is-selected");
      expect(contextRow(h, "Work").getAttribute("aria-label")).toBe("Show all tasks (clear context)");
      await h.click(contextRow(h, "Work"));
      expect(h.ctx.chosenContexts()).toEqual([]);
      expect(contextRows(h)).toEqual(["Work: 2", "Home: 1", "Unassigned: 1"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Hide a context from its row]]
    it("hides a context with a Ctrl+click on its row and says so in the tooltip", async () => {
      const h = await setup({ ...FRI, files: { Inbox: APART }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      contextRow(h, "Work").dispatchEvent(new MouseEvent("mouseenter", { ctrlKey: true }));
      await settle();
      expect(contextRow(h, "Work").getAttribute("aria-label")).toBe("Show only tasks not in Work");
      expect(contextRow(h, "Unassigned").getAttribute("aria-label")).toBe("Show only tasks that belong to a context");
      await h.click(contextRow(h, "Work"), { ctrlKey: true });
      expect(h.ctx.chosenContexts()).toEqual([{ kind: "context", name: "Work", negated: true }]);
      expect(contextRows(h)).toEqual(["Home: 1", "Unassigned: 1"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Choose Unassigned from its row]]
    it("chooses Unassigned by its row", async () => {
      const h = await setup({ ...FRI, files: { Inbox: APART }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      await h.click(contextRow(h, "Unassigned"));
      expect(h.ctx.chosenContexts()).toEqual([{ kind: "unassigned", negated: false }]);
      expect(logTitles(h)).toEqual(["d"]);
      expect(contextRow(h, "Unassigned").classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Context row tooltip]]
    it("says in the tooltips what a click shows", async () => {
      const h = await setup({ ...FRI, files: { Inbox: APART }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      expect(contextRow(h, "Work").getAttribute("aria-label")).toBe("Show only tasks in Work");
      expect(contextRow(h, "Unassigned").getAttribute("aria-label")).toBe("Show only tasks that belong to no context");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completed by contexts#Leave repeating tasks out of the contexts]]
    it("leaves the completed copies of a repeating task out of Contexts", async () => {
      const habit = [1, 2, 3].map((d) => `- [x] Water plants #home 📅 2026-12-0${d} 🔁 every day ✅ 2026-12-0${d}`);
      const h = await setup({ ...FRI, files: { Inbox: lines(habit, "- [x] Fix tap #home ✅ 2026-12-04") }, settings: CONTEXTS });
      await h.click(tab(h, "Contexts"));
      expect(contextRows(h)).toEqual(["Home: 4"]);
      await h.toggle(repeatingSwitch(h));
      expect(contextRows(h)).toEqual(["Home: 1"]);
    });
  });

  describe("repeating tasks in the breakdowns", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Repeating tasks in the breakdowns#Leave out a daily habit]]
    it("leaves the completed copies of a repeating task out of Tags but not out of the summary", async () => {
      const habit = Array.from({ length: 20 }, (_, i) => `- [x] Water plants #home 📅 2026-11-${String(i + 1).padStart(2, "0")} 🔁 every day ✅ 2026-11-${String(i + 1).padStart(2, "0")}`);
      const h = await setup({ ...FRI, files: { Home: lines(habit, "- [x] Fix tap #home ✅ 2026-11-21") }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toEqual(["#home: 21"]);
      expect(repeatingSwitch(h).checked).toBe(true);
      await h.toggle(repeatingSwitch(h));
      expect(tagRows(h)).toEqual(["#home: 1"]);
      expect(summary(h)).toBe("21 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Repeating tasks in the breakdowns#Lists tab]]
    it("counts 1 done in the period for the list and puts its bar at 25% without the repeating copies", async () => {
      const habit = Array.from({ length: 20 }, (_, i) => `- [x] Stretch 📅 2026-12-01 🔁 every day ✅ 2026-12-${String((i % 18) + 1).padStart(2, "0")}`);
      const h = await setup({ ...FRI, files: { Home: lines("- [ ] a", "- [ ] b", "- [ ] c", habit, "- [x] Fix tap ✅ 2026-12-02") }, settings: STATS });
      await h.toggle(repeatingSwitch(h));
      const row = listRow(h, "Home");
      expect(text(row.querySelector(".qx-list-stat-meta"))).toBe("3 open · 1 done in this period · 21 total");
      expect((row.querySelector(".qx-list-stat-fill") as HTMLElement).style.width).toBe("25%");
    });
  });

  describe("completion day", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Completion day#Completed without a completion date]]
    it("counts a completed task without a completion date on its date", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a 📅 2026-12-16" }, settings: STATS });
      expect(kpiVal(h, "Done this week")).toBe("1");
      expect(bar(h, "2026-12-16").getAttribute("aria-label")).toBe("2026-12-16: 1 done");
      await h.click(h.button("Copy weekly report"));
      expect(h.clipboard.text).toContain("- **Home** (1)\n  - [x] a (2026-12-16)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completion day#Completion date wins]]
    it("counts a task on its completion date, not on its date", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a 📅 2026-12-01 ✅ 2026-12-04" }, settings: STATS });
      expect(bar(h, "2026-12-04").getAttribute("aria-label")).toBe("2026-12-04: 1 done");
      expect(bar(h, "2026-12-01").getAttribute("aria-label")).toBe("2026-12-01: 0 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completion day#Streak]]
    it("continues the streak with a completed task dated yesterday", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a ✅ 2026-12-18\n- [x] b 📅 2026-12-17" }, settings: STATS });
      expect(kpiVal(h, "Streak")).toBe("2 days");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completion day#Neither date]]
    it("counts a completed task without dates only in the totals", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a" }, settings: STATS });
      expect(text(h.$(".qx-stats-sub"))).toContain("1 done in total");
      expect(text(listRow(h, "Home").querySelector(".qx-list-stat-meta"))).toBe("0 open · 0 done in this period · 1 total");
      expect(summary(h)).toBe("0 done");
      expect(barCounts(h).filter(Boolean)).toEqual([]);
      expect(logTitles(h)).toEqual([]);
      await h.click(h.button("Copy weekly report"));
      expect(h.clipboard.text).toContain("- **Done this week**: 0");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completion day#Failed task]]
    it("does not count a failed task as completed", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [-] a ❌ 2026-12-16" }, settings: STATS });
      expect(bar(h, "2026-12-16").getAttribute("aria-label")).toBe("2026-12-16: 0 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Completion day]]
    it("counts a task dated after today only once that day is reached", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] early 📅 2026-12-20" }, settings: STATS });
      expect(summary(h)).toBe("0 done");
      expect(logTitles(h)).toEqual([]);
    });
  });

  describe("year in review", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review#Report contents]]
    it("copies the summary of 2025 and confirms it", async () => {
      const h = await setup({
        ...FRI,
        files: { Work: "- [x] A #x ✅ 2025-03-03\n- [x] B #x ✅ 2025-03-04\n- [x] C ✅ 2025-03-04", Home: "- [x] D ✅ 2025-11-07\n- [-] E ❌ 2025-05-02" },
        settings: STATS,
      });
      await chooseKind(h, "Year");
      await h.click(h.$(".qx-period-prev")!);
      await h.click(h.button("Copy year in review"));
      expect(h.clipboard.text).toBe(
        [
          "## Year in review · 2025",
          "",
          "- **Done**: 4 | **Active days**: 3 | **Failed**: 1",
          "- **Longest streak**: 2 days (2025-03-03 ~ 2025-03-04)",
          "- **Best day**: 2025-03-04 (2 done)",
          "- **Busiest month**: Mar 2025 (3 done)",
          "",
          "### 📅 By month",
          "- Jan 2025: 0",
          "- Feb 2025: 0",
          "- Mar 2025: 3",
          "- Apr 2025: 0",
          "- May 2025: 0",
          "- Jun 2025: 0",
          "- Jul 2025: 0",
          "- Aug 2025: 0",
          "- Sep 2025: 0",
          "- Oct 2025: 0",
          "- Nov 2025: 1",
          "- Dec 2025: 0",
          "",
          "### 📋 By list",
          "- **Work**: 3",
          "- **Home**: 1",
          "",
          "### 🏷️ Top tags",
          "- #x: 2",
          "",
          "### 📆 By weekday",
          "- Mon: 1",
          "- Tue: 2",
          "- Wed: 0",
          "- Thu: 0",
          "- Fri: 1",
          "- Sat: 0",
          "- Sun: 0",
        ].join("\n")
      );
      expect(h.notices.at(-1)).toBe("Year in review copied to clipboard");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review#Running year]]
    it("lists only the months up to the current one for the running year", async () => {
      const h = await setup({ now: "2026-03-10T10:00", files: { Home: "- [x] a ✅ 2026-02-02" }, settings: STATS });
      await chooseKind(h, "Year");
      await h.click(h.button("Copy year in review"));
      const l = h.clipboard.text.split("\n");
      const i = l.indexOf("### 📅 By month");
      expect(l.slice(i + 1, l.indexOf("", i))).toEqual(["- Jan 2026: 0", "- Feb 2026: 1", "- Mar 2026: 0"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review#Nothing completed]]
    it("says that nothing was completed in 2024 and adds no further sections", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a ✅ 2026-02-02" }, settings: STATS });
      await chooseKind(h, "Year");
      await h.click(h.$(".qx-period-prev")!);
      await h.click(h.$(".qx-period-prev")!);
      await h.click(h.button("Copy year in review"));
      expect(h.clipboard.text).toBe(["## Year in review · 2024", "", "- **Done**: 0 | **Active days**: 0 | **Failed**: 0", "- (nothing completed this year)"].join("\n"));
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review#No tags]]
    it("writes \"- (no tags)\" under Top tags when no completed task has a tag", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a ✅ 2026-02-02" }, settings: STATS });
      await chooseKind(h, "Year");
      await h.click(h.button("Copy year in review"));
      const l = h.clipboard.text.split("\n");
      expect(l[l.indexOf("### 🏷️ Top tags") + 1]).toBe("- (no tags)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review#Only offered for a year]]
    it("offers no \"Copy year in review\" for a month", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      expect(h.queryByText("button", "Copy year in review")).toBeNull();
      await chooseKind(h, "Year");
      expect(h.queryByText("button", "Copy year in review")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review#Clipboard unavailable]]
    it("shows \"Year in review generated\" when the clipboard cannot be written", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      await chooseKind(h, "Year");
      h.clipboard.failing = true;
      await h.click(h.button("Copy year in review"));
      expect(h.notices.at(-1)).toBe("Year in review generated");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Year in review]]
    it("counts repeating tasks, the 10 most used tags, and tags of subtasks", async () => {
      const tags = Array.from({ length: 12 }, (_, i) => `- [x] t${i} #t${String(i).padStart(2, "0")} ✅ 2026-01-0${(i % 9) + 1}`);
      const h = await setup({ ...FRI, files: { Home: lines(tags, "- [x] r 📅 2026-02-01 🔁 every day ✅ 2026-02-01", "- [x] p ✅ 2026-02-01\n  - [x] s #t00 ✅ 2026-02-01") }, settings: STATS });
      await chooseKind(h, "Year");
      await h.click(h.button("Copy year in review"));
      const l = h.clipboard.text.split("\n");
      expect(l[2]).toBe("- **Done**: 14 | **Active days**: 10 | **Failed**: 0");
      const i = l.indexOf("### 🏷️ Top tags");
      expect(l.slice(i + 1, l.indexOf("", i))).toEqual(["- #t00: 2", ...Array.from({ length: 9 }, (_, k) => `- #t${String(k + 1).padStart(2, "0")}: 1`)]);
    });
  });

  describe("statistics filters", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Filtered by a tag]]
    it("counts only the tasks tagged #work", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #work ✅ 2026-12-18\n- [x] b ✅ 2026-12-18" }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "work", negated: false });
      expect(kpiVal(h, "Done today")).toBe("1");
      expect(bar(h, "2026-12-18").getAttribute("aria-label")).toBe("2026-12-18: 1 done");
      expect(logTitles(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Tag on a subtask]]
    it("counts a task whose subtask has the tag", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] c ✅ 2026-12-18\n  - [x] c1 #work ✅ 2026-12-18\n- [x] d ✅ 2026-12-18" }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "work", negated: false });
      expect(summary(h)).toBe("1 done");
      expect(logTitles(h)).toEqual(["c"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Filtered by a list]]
    it("shows 3 open tasks and only the row of Work for the list filter Work", async () => {
      const h = await setup({ ...FRI, files: { Work: lines(Array.from({ length: 3 }, (_, i) => `- [ ] w${i}`)), Home: lines(Array.from({ length: 5 }, (_, i) => `- [ ] h${i}`)) }, settings: STATS });
      await setFilters(h, { kind: "list", value: "Work", negated: false });
      expect(kpiVal(h, "Open tasks")).toBe("3");
      expect(h.$$(".qx-completed-by .qx-list-stat-name").map(text)).toEqual(["Work"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Excluded tag]]
    it("counts \"1 done\" with -#habit excluding 20 habit completions", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(20, "2026-12-10", "Run #habit "), "- [x] Fix tap ✅ 2026-12-11") }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "habit", negated: true });
      expect(summary(h)).toBe("1 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Pills in Statistics]]
    it("keeps the filters of My day in Statistics and shows their pills", async () => {
      const h = await setup({ files: { Work: "- [ ] w #x 📅 2026-12-05\n- [ ] w2 📅 2026-12-05", Home: "- [ ] h #x 📅 2026-12-05" } });
      await h.click(h.$(".qx-task-tag", h.row("w"))!);
      await h.click(h.$(".qx-task-list", h.row("w"))!, { shiftKey: true });
      expect(h.ctx.filters.map((f) => f.value)).toEqual(["x", "Work"]);
      await h.click(h.railItem("Statistics"));
      expect(h.$$(".qx-filterbar .qx-filter-pill").map(text)).toEqual(["x ×", "Work ×"]);
      expect(kpiVal(h, "Open tasks")).toBe("1");
      await h.click(h.byText(".qx-filterbar .qx-filter-pill", "Work ×"));
      expect(kpiVal(h, "Open tasks")).toBe("2");
      expect(h.$(".qx-stats")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Remove all filters]]
    it("removes all filters with the filter icon", async () => {
      const h = await setup({ files: { Work: "- [ ] w #x", Home: "- [ ] h #x\n- [ ] o" }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "x", negated: false }, { kind: "list", value: "Work", negated: true });
      expect(kpiVal(h, "Open tasks")).toBe("1");
      await h.click(h.$(".qx-filter-clear-all")!);
      expect(h.ctx.filters).toEqual([]);
      expect(kpiVal(h, "Open tasks")).toBe("3");
      expect(h.$(".qx-filterbar")).toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Search is not applied]]
    it("ignores the search text and shows no pill for it", async () => {
      const h = await setup({ files: { Home: "- [ ] invoice\n- [ ] other" }, settings: { defaultSection: "list" } });
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "invoice");
      expect(h.titles()).toEqual(["invoice"]);
      await h.click(h.railItem("Statistics"));
      expect(kpiVal(h, "Open tasks")).toBe("2");
      expect(h.queryByText(".qx-filter-pill", /invoice/)).toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters#Reports are not filtered]]
    it("copies an unfiltered daily report", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #work ✅ 2026-12-18\n- [x] b ✅ 2026-12-18" }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "work", negated: false });
      await h.click(h.button("Copy daily report"));
      expect(h.clipboard.text).toContain("- [x] [Home] a");
      expect(h.clipboard.text).toContain("- [x] [Home] b");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Statistics filters]]
    it("filters the header figures, the quadrant card and the period summary too", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #w ✅ 2026-12-01\n- [x] b ✅ 2026-12-01\n- [ ] c #w [important::yes]\n- [ ] d" }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "w", negated: false });
      expect(text(h.$(".qx-stats-sub"))).toContain("1 done in total");
      expect(h.$$(".qx-quad-stat-val").map(text)).toEqual(["0 (0%)", "1 (100%)", "0 (0%)", "0 (0%)"]);
      expect(summary(h)).toBe("1 done");
    });
  });

  describe("filtering from the breakdowns", () => {
    const TAGS = lines(done(5, "2026-12-10", "x #x "), done(3, "2026-12-11", "y #y "), "- [ ] open");

    // @tg: verifies:: [[openspec:statistics-and-reports#Filtering from the breakdowns#Click a tag]]
    it("filters to #x by clicking its row on Tags", async () => {
      const h = await setup({ ...FRI, files: { Home: TAGS }, settings: STATS });
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toEqual(["#x: 5", "#y: 3"]);
      await h.click(tagRow(h, "x"));
      expect(h.ctx.filters).toEqual([{ kind: "tag", value: "x", negated: false }]);
      expect(h.byText(".qx-filterbar .qx-filter-pill", "x ×")).toBeTruthy();
      expect(summary(h)).toBe("5 done");
      expect(tagRows(h)).toEqual(["#x: 5"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Filtering from the breakdowns#Click the only filter again]]
    it("clears the only filter when its row is clicked again", async () => {
      const h = await setup({ ...FRI, files: { Home: TAGS }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "x", negated: false });
      await h.click(tab(h, "Tags"));
      await h.click(tagRow(h, "x"));
      expect(h.ctx.filters).toEqual([]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Filtering from the breakdowns#Click a list]]
    it("filters to Work by clicking its row on Lists", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: STATS });
      expect(h.$$(".qx-completed-by .qx-list-stat-name").map(text)).toEqual(["Home", "Work"]);
      await h.click(listRow(h, "Work"));
      expect(h.ctx.filters).toEqual([{ kind: "list", value: "Work", negated: false }]);
      expect(h.$$(".qx-completed-by .qx-list-stat-name").map(text)).toEqual(["Work"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Filtering from the breakdowns#Add with Shift]]
    it("adds #x to the filter Work with Shift+click", async () => {
      const h = await setup({ ...FRI, files: { Work: TAGS }, settings: STATS });
      await setFilters(h, { kind: "list", value: "Work", negated: false });
      await h.click(tab(h, "Tags"));
      await h.click(tagRow(h, "x"), { shiftKey: true });
      expect(h.ctx.filters.map((f) => `${f.kind}:${f.value}`)).toEqual(["list:Work", "tag:x"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Filtering from the breakdowns#Exclude with Ctrl]]
    it("excludes #habit with Ctrl+click", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(2, "2026-12-10", "run #habit "), "- [x] other ✅ 2026-12-10") }, settings: STATS });
      await h.click(tab(h, "Tags"));
      await h.click(tagRow(h, "habit"), { ctrlKey: true });
      expect(h.ctx.filters).toEqual([{ kind: "tag", value: "habit", negated: true }]);
      expect(h.byText(".qx-filterbar .qx-filter-pill", "-habit ×")).toBeTruthy();
      expect(summary(h)).toBe("1 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Filtering from the breakdowns#Tooltip]]
    it("gives the rows the tooltips of the task rows", async () => {
      const h = await setup({ ...FRI, files: { Work: TAGS }, settings: STATS });
      expect(listRow(h, "Work").getAttribute("aria-label")).toBe("Show only tasks from Work");
      await h.click(tab(h, "Tags"));
      expect(tagRow(h, "x").getAttribute("aria-label")).toBe("Show only tasks tagged with #x");
    });
  });

  describe("log selection", () => {
    const WEEK = lines(done(2, "2026-12-16", "wed"), done(1, "2026-12-15", "tue"));

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Select a day]]
    it("narrows the log to the clicked day and shows its pill", async () => {
      const h = await setup({ ...FRI, files: { Home: WEEK }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(bar(h, "2026-12-16"));
      expect(bar(h, "2026-12-16").classList).toContain("is-selected");
      expect(logTitles(h)).toEqual(["wed0", "wed1"]);
      expect(text(h.$(".qx-log-pill"))).toBe("2026-12-16 ×");
      expect(summary(h)).toBe("3 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Clear by the pill]]
    it("clears the selection with the pill", async () => {
      const h = await setup({ ...FRI, files: { Home: WEEK }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(bar(h, "2026-12-16"));
      await h.click(h.$(".qx-log-pill")!);
      expect(logTitles(h)).toHaveLength(3);
      expect(h.$$(".qx-bar-col.is-selected")).toHaveLength(0);
      expect(h.$(".qx-log-pill")).toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Clear by clicking again]]
    it("clears the selection when the bar is clicked again", async () => {
      const h = await setup({ ...FRI, files: { Home: WEEK }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(bar(h, "2026-12-16"));
      await h.click(bar(h, "2026-12-16"));
      expect(h.ctx.statsSelection).toBeNull();
      expect(logTitles(h)).toHaveLength(3);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Select a week]]
    it("narrows the log to the clicked week of a quarter", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(1, "2026-10-05", "a"), done(1, "2026-10-11", "b"), done(1, "2026-10-12", "c")) }, settings: STATS });
      await chooseKind(h, "Quarter");
      await h.click(bar(h, "2026-10-05"));
      expect(logTitles(h)).toEqual(["b0", "a0"]);
      expect(text(h.$(".qx-log-pill"))).toBe("2026-10-05 ~ 2026-10-11 ×");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Select a heatmap day]]
    it("narrows the log to the tapped heatmap day", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(3, "2026-03-14"), "- [x] other ✅ 2026-03-15") }, settings: STATS, coarse: true });
      await chooseKind(h, "Year");
      await h.click(cell(h, "2026-03-14"));
      expect(logTitles(h)).toEqual(["t0", "t1", "t2"]);
      expect(text(h.$(".qx-log-pill"))).toBe("2026-03-14 ×");
      expect(cell(h, "2026-03-14").classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Select a weekday]]
    it("narrows the log to the Wednesdays of November", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] w1 ✅ 2026-11-04\n- [x] w2 ✅ 2026-11-18\n- [x] thu ✅ 2026-11-19" }, settings: STATS });
      await h.click(h.$(".qx-period-prev")!);
      await h.click(tab(h, "Weekdays"));
      await h.click(h.byText(".qx-weekday-rows .qx-count-row", /^Wed/));
      expect(logTitles(h)).toEqual(["w2", "w1"]);
      expect(text(h.$(".qx-log-pill"))).toBe("Wed ×");
      expect(h.byText(".qx-weekday-rows .qx-count-row", /^Wed/).classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Another selection replaces it]]
    it("replaces the selection with another bar", async () => {
      const h = await setup({ ...FRI, files: { Home: WEEK }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(bar(h, "2026-12-16"));
      await h.click(bar(h, "2026-12-15"));
      expect(h.$$(".qx-bar-col.is-selected").map((b) => b.dataset.start)).toEqual(["2026-12-15"]);
      expect(text(h.$(".qx-log-pill"))).toBe("2026-12-15 ×");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Changing the period clears it]]
    it("clears the selection when the period changes", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(WEEK, "- [x] before ✅ 2026-12-09") }, settings: STATS });
      await chooseKind(h, "Week");
      await h.click(bar(h, "2026-12-16"));
      await h.click(h.$(".qx-period-prev")!);
      expect(h.ctx.statsSelection).toBeNull();
      expect(h.$(".qx-log-pill")).toBeNull();
      expect(logTitles(h)).toEqual(["before"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#Not selectable]]
    it("selects nothing with a grayed bar of the period before", async () => {
      const h = await setup({ now: "2026-12-03T10:00", files: { Home: "- [x] a ✅ 2026-11-20\n- [x] b ✅ 2026-12-02" }, settings: STATS });
      await h.toggle(previousToggle(h));
      await h.click(bar(h, "2026-11-20"));
      expect(h.ctx.statsSelection).toBeNull();
      expect(h.$(".qx-log-pill")).toBeNull();
      expect(logTitles(h)).toEqual(["b"]);
      // Empty slots are no buttons
      await h.click(h.$(".qx-period-prev")!);
      await h.click(h.$(".qx-period-next")!);
      await h.toggle(previousToggle(h));
      expect(h.$$(".qx-bar-col.is-empty").every((b) => b.tagName !== "BUTTON")).toBe(true);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection#With a filter]]
    it("narrows the filtered log to the clicked day", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #work ✅ 2026-12-16\n- [x] b ✅ 2026-12-16" }, settings: STATS });
      await setFilters(h, { kind: "tag", value: "work", negated: false });
      await h.click(bar(h, "2026-12-16"));
      expect(logTitles(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Log selection]]
    it("narrows the log to a month of a long custom range and leaves the other cards unchanged", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [x] a #x ✅ 2026-02-10\n- [x] b #y ✅ 2026-05-10" }, settings: STATS });
      await chooseKind(h, "Custom");
      await setRange(h, "2025-06-01", "2026-11-30");
      await h.click(bar(h, "2026-02-01"));
      expect(text(h.$(".qx-log-pill"))).toBe("Feb 2026 ×");
      expect(logTitles(h)).toEqual(["a"]);
      await h.click(tab(h, "Tags"));
      expect(tagRows(h)).toEqual(["#x: 1", "#y: 1"]);
    });
  });

  describe("opening a task from the completed log", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Opening a task from the completed log#Open a completed task]]
    it("opens the clicked task in the detail drawer and stays in Statistics", async () => {
      const h = await setup({ files: { Home: "- [x] Pay rent ✅ 2026-12-04" }, settings: STATS });
      await h.click(h.byText(".qx-done-log-row", "Pay rent"));
      expect(h.detail).not.toBeNull();
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("Pay rent");
      expect(h.$(".qx-stats")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Opening a task from the completed log#Reopened in the drawer]]
    it("drops the task from the log when it is reopened in the drawer", async () => {
      const h = await setup({ files: { Home: "- [x] Pay rent ✅ 2026-12-04" }, settings: STATS });
      await h.click(h.byText(".qx-done-log-row", "Pay rent"));
      await h.click(h.button("Reopen", h.detail!));
      expect(logTitles(h)).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] Pay rent"]);
    });
  });

  describe("daily report", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report#Copy from My day]]
    it("copies the daily report from My day and confirms it", async () => {
      const h = await setup({ files: { Home: "- [x] done 📅 2026-12-05 ✅ 2026-12-05" } });
      await h.click(h.byText(".qx-header button", "Report"));
      expect(h.clipboard.text).toContain("## Daily report · 2026-12-05 Sat");
      expect(h.notices.at(-1)).toBe("Daily report copied to clipboard");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report]]
    it("lists today's completions, open tasks with flags and tomorrow's plan, also from the command", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [x] shipped ✅ 2026-12-05",
            "- [ ] urgent one 📅 2026-12-05 [important::yes] [urgent::yes]",
            "- [ ] imp late 📅 2026-12-03 [important::yes]",
            "- [ ] call 📅 2026-12-06 ⏰ 09:30",
          ].join("\n"),
        },
        settings: { autoPostpone: false },
      });
      await h.runCommand("Copy daily report");
      expect(h.clipboard.text).toBe(
        [
          "## Daily report · 2026-12-05 Sat",
          "",
          "- **Done today**: 1 | **To follow up**: 2",
          "",
          "### ✅ Done today",
          "- [x] [Home] shipped",
          "",
          "### 🔄 To follow up / in progress",
          "- [ ] [Home] urgent one (important & urgent)",
          "- [ ] [Home] imp late (important)",
          "",
          "### 📅 Tomorrow's plan (2026-12-06)",
          "- [ ] [Home] call 09:30",
        ].join("\n") + (h.clipboard.text.endsWith("\n") ? "\n" : "")
      );

      const e = await setup({ files: { Home: "" } });
      await e.runCommand("Copy daily report");
      expect(e.clipboard.text).toContain("- (none)");
      expect(e.clipboard.text).toContain("- (today's plan is all cleared)");
      expect(e.clipboard.text).toContain("- (nothing scheduled)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report#Report contents]]
    it("reads done today, to follow up and tomorrow's plan exactly", async () => {
      const h = await setup({
        ...FRI,
        files: {
          Home: "- [x] Pay rent ✅ 2026-12-18",
          Work: "- [ ] Call bank 📅 2026-12-17 [important::yes] [urgent::yes]\n- [ ] Standup 📅 2026-12-19 ⏰ 09:30",
        },
        settings: { autoPostpone: false },
      });
      await h.runCommand("Copy daily report");
      expect(h.clipboard.text.trimEnd()).toBe(
        [
          "## Daily report · 2026-12-18 Fri",
          "",
          "- **Done today**: 1 | **To follow up**: 1",
          "",
          "### ✅ Done today",
          "- [x] [Home] Pay rent",
          "",
          "### 🔄 To follow up / in progress",
          "- [ ] [Work] Call bank (important & urgent)",
          "",
          "### 📅 Tomorrow's plan (2026-12-19)",
          "- [ ] [Work] Standup 09:30",
        ].join("\n")
      );
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report#Empty report]]
    it("fills each empty section with its placeholder", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [ ] later 📅 2026-12-21\n- [ ] undated\n- [x] old ✅ 2026-12-17" } });
      await h.runCommand("Copy daily report");
      const t = h.clipboard.text.split("\n");
      const after = (heading: string) => t[t.findIndex((l) => l.startsWith(heading)) + 1];
      expect(after("### ✅ Done today")).toBe("- (none)");
      expect(after("### 🔄 To follow up")).toBe("- (today's plan is all cleared)");
      expect(after("### 📅 Tomorrow's plan")).toBe("- (nothing scheduled)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report#Copy by command]]
    it("copies the daily report with the command", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-05" } });
      await h.runCommand("Copy daily report");
      expect(h.clipboard.text.split("\n")[0]).toBe("## Daily report · 2026-12-05 Sat");
      expect(h.clipboard.text).toContain("- [x] [Home] a");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report#Copy from the mobile menu]]
    it("copies the daily report from the ⋯ menu of My day on a phone", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-05" }, coarse: true });
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Copy daily report");
      expect(h.clipboard.text.split("\n")[0]).toBe("## Daily report · 2026-12-05 Sat");
      expect(h.clipboard.text).toContain("- [x] [Home] a");
    });
  });

  describe("weekly report", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Weekly report#Next week's plan]]
    it("lists an open task dated next Tuesday under next week's plan", async () => {
      const h = await setup({ files: { Home: "- [ ] review 📅 2026-12-08" }, settings: STATS });
      await h.click(h.button("Copy weekly report"));
      const lines = h.clipboard.text.split("\n");
      expect(lines.slice(lines.indexOf("### 📅 Next week's plan") + 1)[0]).toBe("- [ ] [Home] review (2026-12-08)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Weekly report]]
    it("groups this week's completions by list with their dates and summarizes", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01\n- [x] old ✅ 2026-11-20", Work: "- [x] b ✅ 2026-12-04" }, settings: STATS });
      await h.click(h.button("Copy weekly report"));
      const t = h.clipboard.text;
      expect(t).toContain("- **Done this week**: 2 | **Scheduled next week**: 0");
      expect(t).toContain("- **Home** (1)\n  - [x] a (2026-12-01)");
      expect(t).toContain("- **Work** (1)\n  - [x] b (2026-12-04)");
      expect(t).not.toContain("old");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Weekly report#Report contents]]
    it("reads this week's completions by list and next week's plan exactly", async () => {
      const h = await setup({ ...FRI, files: { Work: "- [x] Review ✅ 2026-12-15\n- [ ] Plan Q1 📅 2026-12-22" }, settings: STATS });
      await h.click(h.button("Copy weekly report"));
      expect(h.clipboard.text.trimEnd()).toBe(
        [
          "## Weekly report · 2026-12-14 ~ 2026-12-20",
          "",
          "- **Done this week**: 1 | **Scheduled next week**: 1",
          "",
          "### ✅ Done this week",
          "- **Work** (1)",
          "  - [x] Review (2026-12-15)",
          "",
          "### 📅 Next week's plan",
          "- [ ] [Work] Plan Q1 (2026-12-22)",
        ].join("\n")
      );
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Weekly report#Not in next week]]
    it("leaves tasks dated this Sunday and the Monday after next week out of next week's plan", async () => {
      const h = await setup({ ...FRI, files: { Home: "- [ ] sunday 📅 2026-12-19\n- [ ] far 📅 2026-12-28" }, settings: STATS });
      await h.click(h.button("Copy weekly report"));
      const t = h.clipboard.text;
      expect(t).toContain("- **Done this week**: 0 | **Scheduled next week**: 0");
      expect(t).not.toContain("sunday");
      expect(t).not.toContain("far");
      const l = t.split("\n");
      expect(l[l.indexOf("### 📅 Next week's plan") + 1]).toBe("- (nothing scheduled)");
    });
  });

  describe("monthly report", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Monthly report#Report of a past month]]
    it("copies the report for November 2026 from My month", async () => {
      const h = await setup({ files: { Home: "- [x] nov ✅ 2026-11-12\n- [x] dec ✅ 2026-12-01" }, settings: { defaultSection: "month" } });
      await h.click(h.byText(".qx-header button", "‹"));
      await h.click(h.byText(".qx-header button", "Report"));
      expect(h.clipboard.text.split("\n")[0]).toBe("## Monthly report · Nov 2026");
      expect(h.clipboard.text).toContain("nov");
      expect(h.clipboard.text).not.toContain("dec (");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Monthly report]]
    it("counts completions and active days and lists them by list, sorted by completion date", async () => {
      const h = await setup({ files: { Home: "- [x] later ✅ 2026-12-04\n- [x] first ✅ 2026-12-01\n- [x] same day ✅ 2026-12-01" }, settings: { defaultSection: "month" } });
      await h.click(h.byText(".qx-header button", "Report"));
      const t = h.clipboard.text;
      expect(t).toContain("- **Done this month**: 3 | **Active days**: 2");
      const items = t.split("\n").filter((l) => l.startsWith("  - [x]"));
      expect(items[0]).toMatch(/^ {2}- \[x\] (first|same day) \(2026-12-01\)$/);
      expect(items[2]).toBe("  - [x] later (2026-12-04)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Monthly report#Report contents]]
    it("heads the November report, counts 3 done on 2 active days and lists them by list, by date", async () => {
      const h = await setup({ files: { Work: "- [x] B ✅ 2026-11-20\n- [x] A ✅ 2026-11-03", Home: "- [x] C ✅ 2026-11-20" }, settings: { defaultSection: "month" } });
      await h.click(h.byText(".qx-header button", "‹"));
      await h.click(h.byText(".qx-header button", "Report"));
      const t = h.clipboard.text;
      const l = t.split("\n");
      expect(l[0]).toBe("## Monthly report · Nov 2026");
      expect(t).toContain("- **Done this month**: 3 | **Active days**: 2");
      expect(t).toContain("- **Work** (2)\n  - [x] A (2026-11-03)\n  - [x] B (2026-11-20)");
      expect(t).toContain("- **Home** (1)\n  - [x] C (2026-11-20)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Monthly report#Nothing completed in the month]]
    it("says that nothing was completed in November 2026", async () => {
      const h = await setup({ files: { Home: "- [x] dec ✅ 2026-12-01\n- [ ] open 📅 2026-11-10" }, settings: { defaultSection: "month", autoPostpone: false } });
      await h.click(h.byText(".qx-header button", "‹"));
      await h.click(h.byText(".qx-header button", "Report"));
      const l = h.clipboard.text.split("\n");
      expect(l[0]).toBe("## Monthly report · Nov 2026");
      expect(l).toContain("- (nothing completed this month)");
    });
  });

  describe("clipboard failure", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Clipboard failure#Clipboard unavailable]]
    it("shows a generated notice instead of a copied one", async () => {
      const h = await setup({ files: { Home: "" }, settings: STATS });
      h.clipboard.failing = true;
      await h.click(h.button("Copy daily report"));
      expect(h.notices.at(-1)).toBe("Daily report generated");
      await h.click(h.button("Copy weekly report"));
      expect(h.notices.at(-1)).toBe("Weekly report generated");
      await h.click(h.railItem("My month"));
      await h.click(h.byText(".qx-header button", "Report"));
      expect(h.notices.some((n) => /copied/i.test(n))).toBe(false);
    });

    // Fails on the current implementation: the report items of the mobile ⋯ menu swallow clipboard
    // errors without any notice.
    // @tg: verifies:: [[openspec:statistics-and-reports#Clipboard failure]]
    it("shows a generated notice when copying from the mobile menu fails", async () => {
      const h = await setup({ files: { Home: "" }, coarse: true });
      h.clipboard.failing = true;
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Copy daily report");
      expect(h.notices.at(-1)).toBe("Daily report generated");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Clipboard failure#Generated notice]]
    it("shows \"Weekly report generated\" when copying the weekly report fails", async () => {
      const h = await setup({ files: { Home: "" }, settings: STATS });
      h.clipboard.failing = true;
      await h.click(h.button("Copy weekly report"));
      expect(h.notices.at(-1)).toBe("Weekly report generated");
    });
  });
});

describe("statistics and reports: streak care and daily goal", () => {
  const WEEKEND = [6, 0];
  /** One task completed on each of the given days of December 2026 */
  const onDays = (...days: number[]) => days.map((d, i) => `- [x] c${i} ✅ 2026-12-${String(d).padStart(2, "0")}`).join("\n");
  /** `n` tasks completed on each given day of December 2026, e.g. `perDay({ 14: 1, 15: 3 })` */
  const perDay = (counts: Record<number, number>) =>
    Object.entries(counts)
      .flatMap(([d, n]) => done(n, `2026-12-${d.padStart(2, "0")}`, `d${d}-`))
      .join("\n");
  const at = (date: string) => ({ now: `${date}T10:00` });
  const records = (h: Harness) => text(h.$(".qx-stats-records"));
  const WORK = { name: "Work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" };

  describe("streak card", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Long streak]]
    it("counts a streak of 400 days", async () => {
      const md = Array.from({ length: 400 }, (_, i) => {
        const d = new Date(2026, 11, 18 - i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return `- [x] t${i} ✅ ${ds}`;
      }).join("\n");
      const h = await setup({ ...FRI, files: { Home: md }, settings: STATS });
      expect(kpiVal(h, "Streak")).toBe("400 days");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Resting today]]
    it("reads \"Resting today\" on a rest day without a completion", async () => {
      const h = await setup({ ...at("2026-12-19"), files: { Home: onDays(17, 18) }, settings: { ...STATS, restDays: WEEKEND } });
      expect(kpiVal(h, "Streak")).toBe("2 days");
      expect(kpiSub(h, "Streak")).toBe("Resting today");
    });

    it("reads \"Resting today\" on a day off without a completion", async () => {
      const h = await setup({ ...at("2026-12-16"), files: { Home: `${onDays(14, 15)}\n- [ ] Sick #off 📅 2026-12-16` }, settings: { ...STATS, dayOffTag: "off" } });
      expect(kpiSub(h, "Streak")).toBe("Resting today");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Bridged day named]]
    it("names this week's bridged day", async () => {
      const h = await setup({ ...FRI, files: { Home: onDays(14, 15, 17, 18) }, settings: { ...STATS, allowMissedDay: true } });
      expect(kpiVal(h, "Streak")).toBe("4 days");
      expect(kpiSub(h, "Streak")).toBe("1 day bridged this week");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Streak and open tasks cards#Chinese texts]]
    it("reads 今天休息 in Chinese", async () => {
      const h = await setup({ ...at("2026-12-19"), files: { Home: onDays(18) }, lang: "zh", settings: { ...STATS, restDays: [6] } });
      expect(text(h.$$(".qx-kpi-card")[2].querySelector(".qx-kpi-sub"))).toBe("今天休息");
    });
  });

  describe("rest in the streak", () => {
    it.each([
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Weekend skipped]]
      ["skips the weekend", "2026-12-21", onDays(17, 18, 21), { restDays: WEEKEND }, "3 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Completion on a rest day]]
      ["counts a completion on a rest day", "2026-12-21", onDays(18, 19), { restDays: WEEKEND }, "2 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#One missed day]]
      ["bridges one missed day", "2026-12-18", onDays(14, 15, 17, 18), { allowMissedDay: true }, "4 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Two missed days in a week]]
      ["ends at a second missed day in a week", "2026-12-18", onDays(14, 17, 18), { allowMissedDay: true }, "2 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Missed days in two weeks]]
      ["bridges a missed day in each of two weeks", "2026-12-22", onDays(17, 19, 20, 22), { allowMissedDay: true }, "4 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Toggle off]]
      ["bridges nothing with the toggle off", "2026-12-18", onDays(14, 15, 17, 18), {}, "2 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Vacation]]
      ["skips the days of a vacation", "2026-12-18", `${onDays(14, 17, 18)}\n- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16`, { dayOffTag: "off" }, "3 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Completed day-off task is not a completion]]
      ["does not count a completed day-off task", "2026-12-18", "- [x] Sick #off 📅 2026-12-18 ✅ 2026-12-18", { dayOffTag: "off" }, "0 days"],
      // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Every day is a rest day]]
      ["ends at the earliest completion when every day is a rest day", "2026-12-18", onDays(1, 10), { restDays: [0, 1, 2, 3, 4, 5, 6] }, "2 days"],
    ])("%s", async (_, date, md, settings, expected) => {
      const h = await setup({ ...at(date), files: { Home: md }, settings: { ...STATS, autoPostpone: false, ...settings } });
      expect(kpiVal(h, "Streak")).toBe(expected);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Rest in the streak#Changing the rest days]]
    it("follows a change of the rest days, also for past days", async () => {
      const h = await setup({ ...at("2026-12-21"), files: { Home: onDays(17, 18, 21) }, settings: STATS });
      expect(kpiVal(h, "Streak")).toBe("1 day");
      h.settings.restDays = WEEKEND;
      h.store.trigger("update");
      await settle();
      expect(kpiVal(h, "Streak")).toBe("3 days");
    });
  });

  describe("personal records", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Personal records#Records]]
    it("shows the longest streak and the best day", async () => {
      const nov = Array.from({ length: 21 }, (_, i) => `- [x] n${i} ✅ 2026-11-${String(2 + i).padStart(2, "0")}`);
      const h = await setup({ ...FRI, files: { Home: lines(nov, done(8, "2026-11-10", "x"), done(1, "2026-12-18", "y")) }, settings: STATS });
      expect(records(h)).toBe("Longest streak: 21 days · Best day: 9");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Personal records#Current streak is the longest]]
    it("counts the current streak", async () => {
      const h = await setup({ ...FRI, files: { Home: onDays(16, 17, 18) }, settings: STATS });
      expect(records(h)).toBe("Longest streak: 3 days · Best day: 1");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Personal records#Records with rest days]]
    it("follows the rest days", async () => {
      const h = await setup({ ...FRI, files: { Home: onDays(7, 8, 9, 10, 11, 14, 15, 16, 17, 18) }, settings: { ...STATS, restDays: WEEKEND } });
      expect(records(h).startsWith("Longest streak: 10 days")).toBe(true);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Personal records#Nothing completed]]
    it("is not shown while nothing was ever completed", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: STATS });
      expect(h.$(".qx-stats-records")).toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Personal records#Records in a context]]
    it("follows the chosen context", async () => {
      const md = lines(done(2, "2026-12-10", "w").map((l) => `${l} #work`), done(5, "2026-12-10", "h").map((l) => `${l} #home`));
      const h = await setup({ ...FRI, files: { Home: md }, settings: { ...STATS, contexts: [WORK], activeContext: "Work" } });
      expect(records(h)).toBe("Longest streak: 1 day · Best day: 2");
    });

    it("does not count completed day-off tasks", async () => {
      const h = await setup({ ...FRI, files: { Home: `${onDays(18)}\n- [x] Sick #off 📅 2026-12-17 ✅ 2026-12-17\n- [x] Rest #off 📅 2026-12-18 ✅ 2026-12-18` }, settings: { ...STATS, dayOffTag: "off" } });
      expect(records(h)).toBe("Longest streak: 1 day · Best day: 1");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Personal records#Chinese interface]]
    it("reads 最长连续 21 天 · 单日最多 9 项 in Chinese", async () => {
      const nov = Array.from({ length: 21 }, (_, i) => `- [x] n${i} ✅ 2026-11-${String(2 + i).padStart(2, "0")}`);
      const h = await setup({ ...FRI, files: { Home: lines(nov, done(8, "2026-11-10", "x")) }, lang: "zh", settings: STATS });
      expect(records(h)).toBe("最长连续 21 天 · 单日最多 9 项");
    });
  });

  describe("goal streak", () => {
    const streakSub = (h: Harness) => text(h.$$(".qx-kpi-card")[2].querySelector(".qx-kpi-sub"));
    const streakVal = (h: Harness) => text(h.$$(".qx-kpi-card")[2].querySelector(".qx-kpi-val"));

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Both figures]]
    it("shows the streak and the goal streak", async () => {
      const h = await setup({ ...FRI, files: { Home: perDay({ 14: 1, 15: 3, 16: 4, 17: 3, 18: 3 }) }, settings: { ...STATS, dailyGoal: 3 } });
      expect(streakVal(h)).toBe("5 days");
      expect(streakSub(h)).toBe("Goal reached 4 days in a row");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Today below the goal]]
    it("does not end the goal streak on today while it is below the goal", async () => {
      const h = await setup({ ...FRI, files: { Home: perDay({ 16: 3, 17: 3, 18: 1 }) }, settings: { ...STATS, dailyGoal: 3 } });
      expect(streakVal(h)).toBe("3 days");
      expect(streakSub(h)).toBe("Goal reached 2 days in a row");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#No goal day]]
    it("names the goal while no day reached it", async () => {
      const h = await setup({ ...FRI, files: { Home: perDay({ 17: 1, 18: 1 }) }, settings: { ...STATS, dailyGoal: 3 } });
      expect(streakVal(h)).toBe("2 days");
      expect(streakSub(h)).toBe("Goal: 3 tasks a day");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Rest days in the goal streak]]
    it("skips rest days in the goal streak", async () => {
      const h = await setup({ ...at("2026-12-21"), files: { Home: perDay({ 17: 2, 18: 2, 21: 2 }) }, settings: { ...STATS, dailyGoal: 2, restDays: WEEKEND } });
      expect(streakSub(h)).toBe("Goal reached 3 days in a row");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Day below the goal ends the goal streak]]
    it("ends the goal streak at a day below the goal", async () => {
      const h = await setup({ ...FRI, files: { Home: perDay({ 15: 2, 16: 1, 17: 2, 18: 2 }) }, settings: { ...STATS, dailyGoal: 2 } });
      expect(streakVal(h)).toBe("4 days");
      expect(streakSub(h)).toBe("Goal reached 2 days in a row");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Changing the goal]]
    it("judges past days by the goal as it is set now", async () => {
      const h = await setup({ ...FRI, files: { Home: perDay({ 16: 2, 17: 2, 18: 2 }) }, settings: { ...STATS, dailyGoal: 2 } });
      expect(streakSub(h)).toBe("Goal reached 3 days in a row");
      h.settings.dailyGoal = 3;
      h.store.trigger("update");
      await settle();
      expect(streakSub(h)).toBe("Goal: 3 tasks a day");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Chinese interface]]
    it("reads 连续 4 天达成目标 in Chinese", async () => {
      const h = await setup({ ...FRI, files: { Home: perDay({ 15: 3, 16: 3, 17: 3, 18: 3 }) }, lang: "zh", settings: { ...STATS, dailyGoal: 3 } });
      expect(streakSub(h)).toBe("连续 4 天达成目标");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Goal streak#Goal off]]
    it("shows the usual texts with the goal off", async () => {
      const h = await setup({ ...FRI, files: { Home: onDays(16, 17, 18) }, settings: STATS });
      expect(streakVal(h)).toBe("3 days");
      expect(streakSub(h)).toBe("Keep up the steady pace");
    });
  });
});
