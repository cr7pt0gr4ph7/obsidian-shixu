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
      expect(cols.at(-1)!.title).toBe("2026-12-05: 2 done");
      expect(cols.map((c) => text(c.querySelector(".sx-bar-val")))).toEqual([...Array(10).fill(""), "1", "", "", "2"]);
      await h.click(h.byText(".sx-seg-btn", "30d"));
      // in the 30-day view only bars of at least 60% of the tallest get a count
      expect(h.$$(".sx-bar-col").map((c) => text(c.querySelector(".sx-bar-val"))).filter(Boolean)).toEqual(["2"]);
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
  });
});
