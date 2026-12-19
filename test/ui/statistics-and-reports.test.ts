// @vitest-environment jsdom
// UI tests for openspec/specs/statistics-and-reports/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const STATS = { defaultSection: "stats" as const };
const kpi = (h: Harness, label: string) => h.$$(".sx-kpi-card").find((c) => text(c.querySelector(".sx-kpi-label")) === label)!;
const kpiVal = (h: Harness, label: string) => text(kpi(h, label).querySelector(".sx-kpi-val"));
const kpiSub = (h: Harness, label: string) => text(kpi(h, label).querySelector(".sx-kpi-sub"));
const card = (h: Harness, title: string) => h.$$(".sx-stats-card").find((c) => text(c.querySelector(".sx-stats-card-title")).startsWith(title))!;
// Friday 2026-12-18, the "now" of most of the newer scenarios
const FRI = { now: "2026-12-18T10:00" };
/** Lines of `n` tasks completed on `date` */
const done = (n: number, date: string, prefix = "t") => Array.from({ length: n }, (_, i) => `- [x] ${prefix}${i} ✅ ${date}`);
const lines = (...groups: (string | string[])[]) => groups.flat().join("\n");
const bars = (h: Harness) => h.$$(".sx-bar-col");
const barCounts = (h: Harness) => bars(h).map((c) => text(c.querySelector(".sx-bar-val")));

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
      expect(text(h.$(".sx-stats-sub"))).toBe("2026-12-05 Sat · 0.1 per day (last 30 days) · 3 done in total");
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
      expect(text(h.$(".sx-stats-sub"))).toBe("2026-12-18 Fri · 1.5 per day (last 30 days) · 200 done in total");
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
    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Switch to 30 days]]
    it("shows 30 bars after clicking 30d, kept for the session", async () => {
      const h = await setup({ files: { Home: "" }, settings: STATS });
      expect(h.$$(".sx-bar-col")).toHaveLength(14);
      await h.click(h.byText(".sx-seg-btn", "30d"));
      expect(h.$$(".sx-bar-col")).toHaveLength(30);
      expect(text(card(h, "Completed in the last"))).toContain("Completed in the last 30 days");
      await h.click(h.railItem("My day"));
      await h.click(h.railItem("Statistics"));
      expect(h.$$(".sx-bar-col")).toHaveLength(30);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart]]
    it("highlights today, has a tooltip per day and shows counts above the bars", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-05\n- [x] b ✅ 2026-12-05\n- [x] c ✅ 2026-12-02" }, settings: STATS });
      const cols = h.$$(".sx-bar-col");
      expect(cols.at(-1)!.classList).toContain("is-today");
      expect(cols.at(-1)!.getAttribute("aria-label")).toBe("2026-12-05: 2 done");
      expect(cols.map((c) => text(c.querySelector(".sx-bar-val")))).toEqual([...Array(10).fill(""), "1", "", "", "2"]);
      await h.click(h.byText(".sx-seg-btn", "30d"));
      // in the 30-day view only bars of at least 60% of the tallest get a count
      expect(h.$$(".sx-bar-col").map((c) => text(c.querySelector(".sx-bar-val"))).filter(Boolean)).toEqual(["2"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#14 days by default]]
    it("shows the last 14 days with today highlighted when first shown", async () => {
      const h = await setup({ ...FRI, files: { Home: "" }, settings: STATS });
      expect(text(card(h, "Completed in the last").querySelector(".sx-stats-card-title"))).toContain("Completed in the last 14 days");
      expect(bars(h)).toHaveLength(14);
      expect(h.byText(".sx-seg-btn", "14d").classList).toContain("is-on");
      expect(bars(h).map((c) => c.classList.contains("is-today"))).toEqual([...Array(13).fill(false), true]);
      expect(bars(h).at(-1)!.getAttribute("aria-label")).toBe("2026-12-18: 0 done");
      expect(bars(h)[0].getAttribute("aria-label")).toBe("2026-12-05: 0 done");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Tooltip and counts]]
    it("gives the bar of 2026-12-16 the tooltip \"2026-12-16: 2 done\" and shows 2 above it", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(2, "2026-12-16")) }, settings: STATS });
      const col = bars(h).find((c) => c.getAttribute("aria-label")!.startsWith("2026-12-16"))!;
      expect(col.getAttribute("aria-label")).toBe("2026-12-16: 2 done");
      expect(text(col.querySelector(".sx-bar-val"))).toBe("2");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Counts in the 30-day view]]
    it("shows the count of a day with 10 completions but not of a day with 2 in the 30-day view", async () => {
      const h = await setup({ ...FRI, files: { Home: lines(done(10, "2026-12-10", "a"), done(2, "2026-11-25", "b")) }, settings: STATS });
      await h.click(h.byText(".sx-seg-btn", "30d"));
      const col = (d: string) => bars(h).find((c) => c.getAttribute("aria-label")!.startsWith(d))!;
      expect(text(col("2026-12-10").querySelector(".sx-bar-val"))).toBe("10");
      expect(text(col("2026-11-25").querySelector(".sx-bar-val"))).toBe("");
      expect(col("2026-11-25").getAttribute("aria-label")).toBe("2026-11-25: 2 done");
      expect(barCounts(h).filter(Boolean)).toEqual(["10"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Trend chart#Choice kept for the session]]
    it("keeps 30 days when switching to All and back, and goes back to 14 after reopening the view", async () => {
      const h = await setup({ files: { Home: "" }, settings: STATS });
      await h.click(h.byText(".sx-seg-btn", "30d"));
      await h.click(h.railItem("All"));
      await h.click(h.railItem("Statistics"));
      expect(bars(h)).toHaveLength(30);
      await h.closeView();
      await h.openView();
      if (!h.$(".sx-stats")) await h.click(h.railItem("Statistics"));
      expect(bars(h)).toHaveLength(14);
    });
  });

  describe("quadrant distribution and list progress", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#List progress]]
    it("puts the progress bar of a list with 3 open tasks and 1 recent completion at 25%", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [x] d ✅ 2026-12-01\n- [x] old ✅ 2025-01-01" }, settings: STATS });
      const row = h.$(".sx-list-stat-row")!;
      expect(text(row.querySelector(".sx-list-stat-name"))).toBe("Home");
      expect((row.querySelector(".sx-list-stat-fill") as HTMLElement).style.width).toBe("25%");
      expect(text(row.querySelector(".sx-list-stat-meta"))).toBe("3 open · 1 done in 30 days · 2 total");
      expect(row.querySelector(".sx-list-ic")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]]
    it("shows open tasks per quadrant with percentages, and 100% for a list with only older completions", async () => {
      const h = await setup({
        files: { Home: "- [ ] q1 [important::yes] [urgent::yes]\n- [ ] q2 [important::yes]\n- [ ] q4a\n- [ ] q4b\n- [x] done [important::yes] ✅ 2026-12-01", Old: "- [x] ancient ✅ 2025-01-01" },
        settings: STATS,
      });
      expect(h.$$(".sx-quad-stat-row").map((r) => `${text(r.querySelector(".sx-quad-stat-name"))}: ${text(r.querySelector(".sx-quad-stat-val"))}`)).toEqual([
        "Ⅰ Important & urgent: 1 (25%)",
        "Ⅱ Important, not urgent: 1 (25%)",
        "Ⅲ Urgent, not important: 0 (0%)",
        "Ⅳ Neither: 2 (50%)",
      ]);
      expect(h.$$(".sx-stack-seg").length).toBeGreaterThan(0);
      const old = h.$$(".sx-list-stat-row").find((r) => text(r.querySelector(".sx-list-stat-name")) === "Old")!;
      expect((old.querySelector(".sx-list-stat-fill") as HTMLElement).style.width).toBe("100%");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#Quadrant distribution]]
    it("shows a stacked bar and the counts 1 (25%), 1 (25%), 0 (0%) and 2 (50%)", async () => {
      const h = await setup({ files: { Home: "- [ ] q1 [important::yes] [urgent::yes]\n- [ ] q2 [important::yes]\n- [ ] n1\n- [ ] n2" }, settings: STATS });
      const c = card(h, "Open tasks by quadrant");
      expect(c).toBeDefined();
      expect([...c.querySelectorAll(".sx-quad-stat-val")].map(text)).toEqual(["1 (25%)", "1 (25%)", "0 (0%)", "2 (50%)"]);
      const segs = [...c.querySelectorAll<HTMLElement>(".sx-stack-seg")];
      expect(segs.length).toBeGreaterThan(0);
      expect(segs.map((s) => s.style.width).filter((w) => w && w !== "0%")).toEqual(["25%", "25%", "50%"]);
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#List row]]
    it("shows the icon of Work, a bar at 25% and \"3 open · 1 done in 30 days · 5 total\"", async () => {
      const h = await setup({
        files: { Work: lines("- [ ] a", "- [ ] b", "- [ ] c", done(1, "2026-12-01", "r"), done(4, "2025-06-01", "o")) },
        settings: { ...STATS, listIcons: { Work: "briefcase" } },
      });
      const row = h.$$(".sx-list-stat-row").find((r) => text(r.querySelector(".sx-list-stat-name")) === "Work")!;
      expect(row.querySelector(".sx-list-ic")!.getAttribute("data-icon")).toBe("briefcase");
      expect((row.querySelector(".sx-list-stat-fill") as HTMLElement).style.width).toBe("25%");
      expect(text(row.querySelector(".sx-list-stat-meta"))).toBe("3 open · 1 done in 30 days · 5 total");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Quadrant distribution and list progress#Only older completed tasks]]
    it("puts the progress bar of a list with only older completions at 100%", async () => {
      const h = await setup({ files: { Old: lines(done(2, "2026-10-01")) }, settings: STATS });
      const row = h.$$(".sx-list-stat-row").find((r) => text(r.querySelector(".sx-list-stat-name")) === "Old")!;
      expect((row.querySelector(".sx-list-stat-fill") as HTMLElement).style.width).toBe("100%");
      expect(text(row.querySelector(".sx-list-stat-meta"))).toBe("0 open · 0 done in 30 days · 2 total");
    });
  });

  describe("this week's log", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#This week's log#Empty week]]
    it("says that nothing was completed this week", async () => {
      const h = await setup({ files: { Home: "- [x] last week ✅ 2026-11-29" }, settings: STATS });
      expect(text(card(h, "Completed this week"))).toContain("Nothing completed this week");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#This week's log]]
    it("groups this week's completions by day, newest first, with checks in the list's color", async () => {
      const h = await setup({
        files: { Home: "- [x] mon ✅ 2026-11-30\n- [x] fri ✅ 2026-12-04", Work: "- [x] fri2 ✅ 2026-12-04" },
        settings: { ...STATS, listColors: { Home: "blue", Work: "green" } },
      });
      const days = h.$$(".sx-done-log-day");
      expect(days.map((d) => text(d.querySelector(".sx-done-log-date")))).toEqual(["12-04 Fri", "11-30 Mon"]);
      expect([...days[0].querySelectorAll(".sx-done-log-title")].map(text).sort()).toEqual(["fri", "fri2"]);
      const fri2 = [...days[0].querySelectorAll(".sx-done-log-row")].find((r) => text(r.querySelector(".sx-done-log-title")) === "fri2")!;
      expect(fri2.querySelector(".sx-done-log-check")!.classList).toContain("c-green");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#This week's log#Grouped by day]]
    it("lists 12-17 with its two tasks first, then 12-15, with checks in the lists' colors", async () => {
      const h = await setup({
        ...FRI,
        files: { Work: "- [x] review ✅ 2026-12-15", Home: "- [x] shop ✅ 2026-12-17\n- [x] cook ✅ 2026-12-17\n- [x] last week ✅ 2026-12-13" },
        settings: { ...STATS, listColors: { Work: "red", Home: "blue" } },
      });
      const days = h.$$(".sx-done-log-day");
      expect(days.map((d) => text(d.querySelector(".sx-done-log-date")))).toEqual(["12-17 Thu", "12-15 Tue"]);
      expect([...days[0].querySelectorAll(".sx-done-log-title")].map(text).sort()).toEqual(["cook", "shop"]);
      expect([...days[1].querySelectorAll(".sx-done-log-title")].map(text)).toEqual(["review"]);
      for (const check of days[0].querySelectorAll(".sx-done-log-check")) {
        expect(text(check)).toBe("✓");
        expect(check.classList).toContain("c-blue");
      }
      expect(days[1].querySelector(".sx-done-log-check")!.classList).toContain("c-red");
    });
  });

  describe("daily report", () => {
    // @tg: verifies:: [[openspec:statistics-and-reports#Daily report#Copy from My day]]
    it("copies the daily report from My day and confirms it", async () => {
      const h = await setup({ files: { Home: "- [x] done 📅 2026-12-05 ✅ 2026-12-05" } });
      await h.click(h.byText(".sx-header button", "Report"));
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
      await h.click(h.$(".sx-mobile-more-btn")!);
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
      await h.click(h.byText(".sx-header button", "‹"));
      await h.click(h.byText(".sx-header button", "Report"));
      expect(h.clipboard.text.split("\n")[0]).toBe("## Monthly report · Nov 2026");
      expect(h.clipboard.text).toContain("nov");
      expect(h.clipboard.text).not.toContain("dec (");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Monthly report]]
    it("counts completions and active days and lists them by list, sorted by completion date", async () => {
      const h = await setup({ files: { Home: "- [x] later ✅ 2026-12-04\n- [x] first ✅ 2026-12-01\n- [x] same day ✅ 2026-12-01" }, settings: { defaultSection: "month" } });
      await h.click(h.byText(".sx-header button", "Report"));
      const t = h.clipboard.text;
      expect(t).toContain("- **Done this month**: 3 | **Active days**: 2");
      const items = t.split("\n").filter((l) => l.startsWith("  - [x]"));
      expect(items[0]).toMatch(/^ {2}- \[x\] (first|same day) \(2026-12-01\)$/);
      expect(items[2]).toBe("  - [x] later (2026-12-04)");
    });

    // @tg: verifies:: [[openspec:statistics-and-reports#Monthly report#Report contents]]
    it("heads the November report, counts 3 done on 2 active days and lists them by list, by date", async () => {
      const h = await setup({ files: { Work: "- [x] B ✅ 2026-11-20\n- [x] A ✅ 2026-11-03", Home: "- [x] C ✅ 2026-11-20" }, settings: { defaultSection: "month" } });
      await h.click(h.byText(".sx-header button", "‹"));
      await h.click(h.byText(".sx-header button", "Report"));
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
      await h.click(h.byText(".sx-header button", "‹"));
      await h.click(h.byText(".sx-header button", "Report"));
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
      await h.click(h.byText(".sx-header button", "Report"));
      expect(h.notices.some((n) => /copied/i.test(n))).toBe(false);
    });

    // Fails on the current implementation: the report items of the mobile ⋯ menu swallow clipboard
    // errors without any notice.
    // @tg: verifies:: [[openspec:statistics-and-reports#Clipboard failure]]
    it("shows a generated notice when copying from the mobile menu fails", async () => {
      const h = await setup({ files: { Home: "" }, coarse: true });
      h.clipboard.failing = true;
      await h.click(h.$(".sx-mobile-more-btn")!);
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
