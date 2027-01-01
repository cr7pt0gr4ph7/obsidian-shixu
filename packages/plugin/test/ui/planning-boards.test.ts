// @vitest-environment jsdom
// UI tests for openspec/specs/planning-boards/spec.md
import { describe, expect, it, vi } from "vitest";
import { EMOJIS } from "../emojiFields";
import { flushSync } from "svelte";
import type { Harness } from "./harness";
import { css, TASKS, settle, setup, text } from "./harness";
import { WORK } from "./helpers";

const cards = (h: Harness) => h.$$(".qx-day-card");
const cardTitles = (h: Harness) => cards(h).map((c) => text(c.querySelector(".qx-day-card-title")));
const cardFor = (h: Harness, label: string) => cards(h).find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
const bodyTitles = (card: Element) => [...card.querySelectorAll(".qx-day-card-body > .qx-task")].map((r) => text(r.querySelector(":scope > .qx-task-line .qx-title-text")));
const navBtn = (h: Harness, label: string) => h.byText(".qx-header button", label);
const hmCell = (h: Harness, day: number) => h.$$(".qx-hm-cell:not(.is-blank)").find((c) => text(c.querySelector(".qx-hm-num")) === String(day))!;
/** The day cards beside the calendar of My month */
const streamDates = (h: Harness) => h.$$(".qx-month-day-card").map((c) => c.dataset.date!);
const streamCard = (h: Harness, d: string) => h.$(`.qx-month-day-card[data-date='${d}']`)!;
const tlRow = (h: Harness, hour: string) => h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === hour)!;
const dateInputs = (h: Harness) => h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]");
// The timeline (board layout of My day and My week)
const WEEK_BOARD = { defaultSection: "week", weekLayout: "board" as const, autoPostpone: false };
const DAY_BOARD = { defaultSection: "day", dayLayout: "board" as const, autoPostpone: false };
const tlHeads = (h: Harness) => h.$$(".qx-tlb-head");
const tlDates = (h: Harness) => tlHeads(h).map((c) => c.dataset.date);
const tlHead = (h: Harness, d: string) => h.$(`.qx-tlb-head[data-date="${d}"]`)!;
/** The least widths of the timeline's parts in pixels: jsdom has no layout, so they are read from its styles */
const timelineWidths = (h: Harness) => {
  const px = (name: string) => parseFloat(css(h.$(".qx-tlb")!).getPropertyValue(name));
  return { labels: px("--qx-tlb-label-w"), column: px("--qx-tlb-col-min"), padding: px("--qx-tlb-pad-x") };
};
const tlCell = (h: Harness, d: string, hour: number) => h.$(`.qx-tlb-cell[data-date="${d}"][data-hour="${hour}"]`)!;
const tlStrip = (h: Harness, d: string) => h.$(`.qx-tlb-strip-day[data-date="${d}"]`)!;
const tlChipBox = (h: Harness, d: string) => h.$(`.qx-tlb-chips[data-date="${d}"]`)!;
const tlTitles = (root: Element | null) => [...(root?.querySelectorAll(".qx-tlb-item .qx-tlb-title") ?? [])].map((e) => text(e));
const tlChips = (h: Harness, d: string) => tlTitles(tlChipBox(h, d));
const tlEvents = (h: Harness, d: string, hour: number) => tlTitles(tlCell(h, d, hour));
const tlItem = (h: Harness, title: string, root: ParentNode = h.root) =>
  [...root.querySelectorAll<HTMLElement>(".qx-tlb-item")].find((e) => text(e.querySelector(".qx-tlb-title")) === title)!;
const tlBar = (h: Harness, title: string) => [...h.$$(".qx-tlb-bar")].find((e) => text(e.querySelector(".qx-tlb-title")) === title);
/** Columns a bar spans, as dates, from its grid placement */
const barDates = (h: Harness, title: string) => {
  const bar = tlBar(h, title)!;
  const [a, b] = bar.style.gridColumn.split("/").map((x) => Number(x.trim()));
  return tlDates(h).slice(a - 1, b - 1);
};

describe("planning boards", () => {
  describe("tasks on a day", () => {
    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Multi-day task]]
    it("shows a multi-day task on every day it covers in My day and My week", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-08 📅 2026-12-10" }, settings: { daySpan: 7 } });
      const days = (labels: string[]) => labels.map((l) => bodyTitles(cardFor(h, l)).includes("trip"));
      expect(days(["Dec 7", "Dec 8", "Dec 9", "Dec 10", "Dec 11"])).toEqual([false, true, true, true, false]);
      await h.click(h.railItem("My week"));
      await h.click(navBtn(h, "›"));
      expect(days(["Dec 7", "Dec 8", "Dec 9", "Dec 10", "Dec 11"])).toEqual([false, true, true, true, false]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day]]
    it("shows start-only tasks on their start date and overdue open tasks on today only", async () => {
      const h = await setup({
        files: { Home: "- [ ] begin 🛫 2026-12-06\n- [ ] late 📅 2026-12-01\n- [x] late done 📅 2026-12-01 ✅ 2026-12-01\n- [ ] sub parent\n  - [ ] child 📅 2026-12-05" },
        settings: { autoPostpone: false, daySpan: 3, hideDoneByView: { tasks: true, plan: false, month: false } },
      });
      expect(bodyTitles(cardFor(h, "Today"))).toEqual(["late"]);
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual(["begin"]);
      await h.click(navBtn(h, "›"));
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual(["begin"]);
      expect(h.queryRow("late")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Task on its date]]
    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Start date only]]
    it("shows a task with a date or only a start date on that day alone", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09\n- [ ] b 🛫 2026-12-08" }, settings: { daySpan: 7 } });
      const days = (title: string) => cards(h).filter((c) => bodyTitles(c).includes(title)).map((c) => text(c.querySelector(".qx-day-card-title")));
      expect(cards(h)).toHaveLength(7);
      expect(days("a")).toEqual(["Dec 9 Wed"]);
      expect(days("b")).toEqual(["Dec 8 Tue"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Overdue tasks on today]]
    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Overdue tasks only on today]]
    it("shows an open overdue task on today's card alone, and none completed on its own day", async () => {
      const h = await setup({
        files: { Home: "- [ ] late 📅 2026-12-15\n- [x] late done 📅 2026-12-15 ✅ 2026-12-15" },
        now: "2026-12-18T10:00",
        settings: { autoPostpone: false, daySpan: 3, hideDoneByView: { tasks: true, plan: false, month: false } },
      });
      expect(cards(h).map(bodyTitles)).toEqual([["late"], [], []]);
      expect(cardTitles(h)).toEqual(["Today · Dec 18 Fri", "Tomorrow · Dec 19 Sat", "In 2 days · Dec 20 Sun"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Subtasks do not appear on their own]]
    it("does not show a dated subtask of a task without a date", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] b 📅 2026-12-09\n- [ ] c 📅 2026-12-09" }, settings: { daySpan: 7 } });
      expect(h.titles(cardFor(h, "Dec 9"))).toEqual(["c"]);
      expect(h.titles()).toEqual(["c"]);
    });

    const DONE_UNDATED = {
      files: { Home: "- [x] a ✅ 2026-12-18\n- [-] b ❌ 2026-12-18\n- [x] c ✅ 2026-12-16\n- [x] d\n- [/] e ✅ 2026-12-18" },
      now: "2026-12-18T10:00",
      settings: { hideDoneByView: { tasks: false, plan: false, month: false } },
    };

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Completed task without a date]]
    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Completed task without any date]]
    it("shows completed and failed tasks without a date on their completion date", async () => {
      const h = await setup(DONE_UNDATED);
      const day = (d: string) => h.titles(h.$(`.qx-day-card[data-date="${d}"]`)!).sort();
      expect(day("2026-12-18")).toEqual(["a", "b"]);
      await h.click(h.railItem("My week"));
      expect(day("2026-12-18")).toEqual(["a", "b"]);
      expect(day("2026-12-16")).toEqual(["c"]);
      expect(h.titles()).not.toContain("d");
      // In progress is open: a left-over completion date places nothing
      expect(h.titles()).not.toContain("e");
      await h.click(h.railItem("My month"));
      expect(h.titles(streamCard(h, "2026-12-18")).sort()).toEqual(["a", "b"]);
      expect(h.titles(streamCard(h, "2026-12-16"))).toEqual(["c"]);
      await h.click(h.railItem("Schedule"));
      expect(h.titles(h.$(".qx-timeline-allday")!).sort()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Completed task with a date]]
    it("shows completed tasks with a date or a deadline on that day and on their completion date", async () => {
      const h = await setup({ ...DONE_UNDATED, files: { Home: "- [x] a 📅 2026-12-15 ✅ 2026-12-18\n- [x] b 🗓️ 2026-12-16 ✅ 2026-12-18" } });
      expect(h.titles(cardFor(h, "Today")).sort()).toEqual(["a", "b"]);
      const days = (cls: string) => h.$$(cls).map((c) => [c.dataset.date, h.titles(c).sort()]).filter(([, t]) => t!.length);
      const both = [["2026-12-15", ["a"]], ["2026-12-16", ["b"]], ["2026-12-18", ["a", "b"]]];
      await h.click(h.railItem("My week"));
      expect(days(".qx-day-card")).toEqual(both);
      await h.click(h.railItem("My month"));
      expect(days(".qx-month-day-card")).toEqual(both);
      await h.click(h.railItem("Schedule"));
      expect(h.titles(h.$(".qx-timeline-allday")!).sort()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Completing an overdue task]]
    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Completing an overdue task moves the bar]]
    it("keeps an overdue task completed today among today's completed tasks and counts it", async () => {
      const h = await setup({ files: { Home: "- [ ] late 📅 2026-12-15\n- [ ] b 📅 2026-12-18" }, now: "2026-12-18T10:00", settings: { autoPostpone: false } });
      expect(text(h.$(".qx-day-progress-text"))).toBe("0/2 (0%)");
      await h.click(h.row("late").querySelector(".qx-circle")!);
      await vi.waitFor(() => expect(h.lines("Home")[0]).toBe("- [x] late 📅 2026-12-15 ✅ 2026-12-18"));
      await h.click(h.$(".qx-day-progress")!);
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/2 (50%)");
      expect(h.$$(".qx-day-done-title").map(text)).toEqual(["late"]);
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      await h.click(h.railItem("My week"));
      expect(h.titles(h.$('.qx-day-card[data-date="2026-12-15"]')!)).toEqual(["late"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Filters ask for the planned day]]
    it("finds a completed task by its planned day alone", async () => {
      const h = await setup({ ...DONE_UNDATED, files: { Home: "- [x] a 📅 2026-12-15 ✅ 2026-12-18\n- [x] b 📅 2026-12-18 ✅ 2026-12-18" } });
      await h.click(h.railItem("My week"));
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "date:today");
      expect(h.titles()).toEqual(["b"]);
    });
  });

  describe("completed tasks of a day", () => {
    const shown = { autoPostpone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
    const now = "2026-12-18T10:00";
    const heads = (root: ParentNode) => [...root.querySelectorAll(".qx-done-area-head")].map(text);
    /** Area headings and titles in the order they are shown */
    const listing = (root: ParentNode, title: string) => [...root.querySelectorAll(`.qx-done-area-head, ${title}`)].map(text);

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#Three areas]]
    it("sorts them into three areas in the done list and in the card", async () => {
      const Home = "- [x] late 📅 2026-12-15 ✅ 2026-12-18\n- [x] done 📅 2026-12-18 ✅ 2026-12-18\n- [x] ahead 📅 2026-12-20 ✅ 2026-12-18\n- [x] before 📅 2026-12-18 ✅ 2026-12-17\n- [ ] open 📅 2026-12-18";
      const h = await setup({ files: { Home }, now, settings: shown });
      const all = listing(h.$(".qx-day-done-list")!, ".qx-day-done-title");
      const [first, day, other] = ["Planned earlier, completed this day", "Completed this day", "Completed on another day"];
      expect(all.filter((t) => t === first || t === day || t === other)).toEqual([first, day, other]);
      expect(all.slice(0, 2)).toEqual([first, "late"]);
      expect(all.slice(3, 5).sort()).toEqual(["ahead", "done"]);
      expect(all.slice(5)).toEqual([other, "before"]);
      expect(h.$$(".qx-day-done-date").map(text)).toEqual(["12/15 Tue", "Yesterday"]);
      expect(listing(cardFor(h, "Today").querySelector(".qx-day-card-body")!, ".qx-title-text")).toEqual(["open", ...all]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#Task in different areas of two days]]
    it("lists a task completed late on both days, in another area each", async () => {
      const h = await setup({ files: { Home: "- [x] late 📅 2026-12-15 ✅ 2026-12-18" }, now, settings: { ...shown, defaultSection: "week" } });
      const day = (d: string) => listing(h.$(`.qx-day-card[data-date="${d}"]`)!, ".qx-title-text");
      expect(day("2026-12-15")).toEqual(["Completed on another day", "late"]);
      expect(day("2026-12-18")).toEqual(["Planned earlier, completed this day", "late"]);
      expect(day("2026-12-16")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#No headings on an ordinary day]]
    it("shows no heading when all were planned for the day and completed on it", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-18 ✅ 2026-12-18\n- [x] b ✅ 2026-12-18\n- [ ] c 📅 2026-12-18" }, now, settings: shown });
      expect(heads(h.root)).toEqual([]);
      expect(h.$$(".qx-day-done-title")).toHaveLength(2);
    });

    it("puts group headers inside each area", async () => {
      const h = await setup({
        files: { Home: "- [x] late #one 📅 2026-12-15 ✅ 2026-12-18\n- [x] done #one 📅 2026-12-18 ✅ 2026-12-18" },
        now,
        settings: { ...shown, groupTasks: "rules", groupingRules: [{ enabled: true, header: "Header 1", match: "#one" }] },
      });
      const body = cardFor(h, "Today").querySelector(".qx-day-card-body")!;
      expect(heads(body)).toHaveLength(2);
      expect([...body.querySelectorAll(".qx-task-group-head")].every((e) => e.getAttribute("aria-level") === "5")).toBe(true);
    });

    const LATE = "- [x] a 📅 2026-12-15 ✅ 2026-12-18\n- [-] b 📅 2026-12-15 ❌ 2026-12-18";

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#Icons for tasks closed on another day]]
    it("marks tasks closed on another day than planned with an icon per area, a failed one in red", async () => {
      const h = await setup({ files: { Home: LATE }, now, settings: { ...shown, defaultSection: "week" } });
      const circle = (d: string, t: string) => h.row(t, h.$(`.qx-day-card[data-date="${d}"]`)!).querySelector(".qx-circle")!;
      for (const [day, name] of [["2026-12-18", "history"], ["2026-12-15", "rotate-cw-clock"]]) {
        expect(["a", "b"].map((t) => circle(day, t).dataset.icon)).toEqual([name, name]);
        expect(["a", "b"].map((t) => circle(day, t).classList.contains("is-off-plan"))).toEqual([true, true]);
        expect(["a", "b"].map((t) => circle(day, t).classList.contains("is-off-plan-fail"))).toEqual([false, true]);
      }
      expect(h.$$(".qx-meta-planned").map(text)).toHaveLength(2);
      expect(text(h.$(".qx-meta-planned"))).toBe("planned 12/15 Tue");
    });

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#Tooltips of the icons]]
    it("tells the planned day or the completion day in the tooltip of the icon", async () => {
      const files = { Home: `${LATE}\n- [x] c 📅 2026-12-18 ✅ 2026-12-18\n- [x] d 📅 2026-12-18\n- [ ] e 📅 2026-12-18` };
      const h = await setup({ files, now, settings: { ...shown, defaultSection: "week" } });
      const names = (d: string, ts: string[]) =>
        ts.map((t) => h.row(t, h.$(`.qx-day-card[data-date="${d}"]`)!).querySelector(".qx-circle")!).map((c) => [c.getAttribute("aria-label"), c.getAttribute("aria-description")]);
      expect(names("2026-12-18", ["a", "b", "c", "d", "e"])).toEqual([
        ["Originally planned for 2026-12-15 Tue", "Reopen"],
        ["Originally planned for 2026-12-15 Tue", "Reopen"],
        ["Completed on 2026-12-18 Fri", "Reopen"],
        ["Reopen", null],
        ["Complete", null],
      ]);
      expect(names("2026-12-15", ["a", "b"])).toEqual([
        ["Completed on 2026-12-18 Fri", "Reopen"],
        ["Failed on 2026-12-18 Fri", "Reopen"],
      ]);
      await h.click(h.railItem("My day"));
      const tips = Object.fromEntries(h.$$(".qx-day-done-item").map((e) => [text(e.querySelector(".qx-day-done-title")), e.querySelector(".qx-day-done-ic")!.getAttribute("aria-label")]));
      expect(tips).toEqual({ a: "Originally planned for 2026-12-15 Tue", b: "Originally planned for 2026-12-15 Tue", c: "Completed on 2026-12-18 Fri", d: null });
    });

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#Tooltips of the headings]]
    it("explains each area in the tooltip of its heading, which keeps its text as its name", async () => {
      const h = await setup({ files: { Home: `${LATE}\n- [x] c 📅 2026-12-18 ✅ 2026-12-18\n- [x] d 📅 2026-12-18 ✅ 2026-12-17` }, now, settings: shown });
      for (const root of [h.$(".qx-day-done-list")!, cardFor(h, "Today").querySelector(".qx-day-card-body")!]) {
        const hs = [...root.querySelectorAll(".qx-done-area-head")];
        expect(hs.map((e) => e.getAttribute("aria-label"))).toEqual([
          "Tasks planned for an earlier day that were completed or failed on this day",
          "Tasks completed or failed on this day that were planned for it, for a later day or for no day",
          "Tasks planned for this day that were completed or failed on an earlier or later day",
        ]);
        expect(hs.map((e) => text(document.getElementById(e.getAttribute("aria-labelledby")!)))).toEqual(hs.map(text));
      }
    });

    // @tg: verifies:: [[openspec:planning-boards#Completed tasks of a day#Icon in the timeline and Schedule]]
    it("shows the icons in the timeline and in Schedule too", async () => {
      const h = await setup({ files: { Home: LATE.replace("2026-12-15 ✅", "2026-12-15 ⏰ 09:00 ✅") }, now, settings: { ...WEEK_BOARD, ...shown } });
      const icons = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>(".qx-circle.is-off-plan")].map((c) => [c.dataset.icon, c.getAttribute("aria-label")]);
      const planned = ["history", "Originally planned for 2026-12-15 Tue"];
      expect([icons(tlCell(h, "2026-12-18", 9)), icons(tlChipBox(h, "2026-12-18"))]).toEqual([[planned], [planned]]);
      expect(icons(tlCell(h, "2026-12-15", 9))).toEqual([["rotate-cw-clock", "Completed on 2026-12-18 Fri"]]);
      expect(icons(tlChipBox(h, "2026-12-15"))).toEqual([["rotate-cw-clock", "Failed on 2026-12-18 Fri"]]);
      await h.click(h.railItem("Schedule"));
      expect(icons(h.root)).toEqual([planned, planned]);
    });
  });

  describe("multi-day progress badge", () => {
    // @tg: verifies:: [[openspec:planning-boards#Multi-day progress badge#Middle day]]
    it("reads 12/8~12/10 · day 2/3 on December 9", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-08 📅 2026-12-10" }, settings: { daySpan: 7 } });
      const row = h.row("trip", cardFor(h, "Dec 9"));
      expect(text(row.querySelector(".qx-meta-span"))).toBe("12/8~12/10 · day 2/3");
    });

    // @tg: verifies:: [[openspec:planning-boards#Multi-day progress badge]]
    it("appends the time", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-05 📅 2026-12-06 ⏰ 09:15" }, settings: { daySpan: 3 } });
      expect(text(h.row("trip", cardFor(h, "Tomorrow")).querySelector(".qx-meta-span"))).toBe("12/5~12/6 · day 2/2 09:15");
    });

    // @tg: verifies:: [[openspec:planning-boards#Multi-day progress badge#Badge with time]]
    it("reads 12/8~12/10 · day 3/3 and the time on December 10", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-08 📅 2026-12-10 ⏰ 09:00" }, settings: { daySpan: 7 } });
      expect(text(h.row("trip", cardFor(h, "Dec 10")).querySelector(".qx-meta-span"))).toBe("12/8~12/10 · day 3/3 09:00");
    });
  });

  describe("My day", () => {
    // @tg: verifies:: [[openspec:planning-boards#My day#Day span]]
    // @tg: verifies:: [[openspec:planning-boards#My day#Today only]]
    it("shows seven day cards after clicking 7 days, also after a restart", async () => {
      const h = await setup({ files: { Home: "" } });
      expect(cards(h)).toHaveLength(3);
      await h.click(h.byText(".qx-seg-btn", "7 days"));
      expect(cards(h)).toHaveLength(7);
      expect(h.saved.daySpan).toBe(7);
      await h.restart();
      expect(cards(h)).toHaveLength(7);
      await h.click(h.byText(".qx-seg-btn", "Today only"));
      expect(cards(h)).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:planning-boards#My day#Navigate]]
    it("shows tomorrow and the two days after it after clicking ›", async () => {
      const h = await setup({ files: { Home: "" } });
      expect(cardTitles(h)).toEqual(["Today · Dec 5 Sat", "Tomorrow · Dec 6 Sun", "In 2 days · Dec 7 Mon"]);
      await h.click(navBtn(h, "›"));
      expect(cardTitles(h)).toEqual(["Tomorrow · Dec 6 Sun", "In 2 days · Dec 7 Mon", "Dec 8 Tue"]);
      await h.click(navBtn(h, "‹"));
      await h.click(navBtn(h, "‹"));
      expect(cardTitles(h)[0]).toBe("Dec 4 Fri");
      await h.click(navBtn(h, "Today"));
      expect(cardTitles(h)[0]).toBe("Today · Dec 5 Sat");
    });

    // @tg: verifies:: [[openspec:planning-boards#My day#Three days by default]]
    it("shows today and the next two days in a new installation", async () => {
      const h = await setup({ files: { "Projects/Tasks/Home.md": "# Home\n" }, now: "2026-12-18T10:00", rawData: undefined });
      await h.click(h.railItem("My day"));
      expect(cardTitles(h)).toEqual(["Today · Dec 18 Fri", "Tomorrow · Dec 19 Sat", "In 2 days · Dec 20 Sun"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My day#Back to today]]
    it("starts at today again after › twice and Today", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(navBtn(h, "›"));
      await h.click(navBtn(h, "›"));
      expect(cardTitles(h)[0]).toBe("In 2 days · Dec 7 Mon");
      await h.click(navBtn(h, "Today"));
      expect(cardTitles(h)[0]).toBe("Today · Dec 5 Sat");
    });

    // @tg: verifies:: [[openspec:planning-boards#My day#Previous day]]
    it("starts at yesterday, without a Today label, after ‹", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(navBtn(h, "‹"));
      expect(cardTitles(h)[0]).toBe("Dec 4 Fri");
    });

    // @tg: verifies:: [[openspec:planning-boards#My day]]
    it("shows the open count, a + for a new task on that day and tasks in the sort order", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-06\n- [ ] a 📅 2026-12-06 [important::yes]\n- [x] c 📅 2026-12-06 ✅ 2026-12-05" } });
      const tomorrow = cardFor(h, "Tomorrow");
      expect(text(tomorrow.querySelector(".qx-col-count"))).toBe("2");
      expect(bodyTitles(tomorrow)).toEqual(["a", "b"]);
      await h.click(h.$$(".qx-sec-add-btn", tomorrow).at(-1)!);
      expect(dateInputs(h)[1].value).toBe("2026-12-06");
    });

    // @tg: verifies:: [[openspec:planning-boards#My day#Card contents]]
    it("shows the date, the number of open tasks, + and all tasks in the current sort order", async () => {
      const h = await setup({
        files: { Home: "- [ ] low 📅 2026-12-06\n- [x] done 📅 2026-12-06 ✅ 2026-12-05\n- [ ] high 📅 2026-12-06 [important::yes] [urgent::yes]" },
        settings: { sortMode: "priority", hideDoneByView: { tasks: true, plan: false, month: false } },
      });
      const card = cardFor(h, "Tomorrow");
      expect(text(card.querySelector(".qx-day-card-title"))).toBe("Tomorrow · Dec 6 Sun");
      expect(text(card.querySelector(".qx-col-count"))).toBe("2");
      expect(card.querySelector(".qx-sec-add-btn")).not.toBeNull();
      expect(h.titles(card).slice(0, 2)).toEqual(["high", "low"]);
      expect(h.titles(card).sort()).toEqual(["done", "high", "low"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My day#New task on a day]]
    it("opens New task with the date of the card whose + is clicked", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00" });
      await h.click(cardFor(h, "Dec 20").querySelector(".qx-sec-add-btn")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-20");
    });
  });

  describe("day cards", () => {
    // @tg: verifies:: [[openspec:planning-boards#Day cards#Drop on a later day]]
    it("reschedules a task of today dropped on tomorrow", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.drag(h.row("a"), cardFor(h, "Tomorrow"));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1]"]);
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day cards]]
    // @tg: verifies:: [[openspec:planning-boards#Day cards#Collapse a later card]]
    // @tg: verifies:: [[openspec:planning-boards#Day cards#First card is not collapsible]]
    it("collapses cards after the first, but not the first", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-06" } });
      await h.click(h.$(".qx-day-card-head", cardFor(h, "Today"))!);
      expect(bodyTitles(cardFor(h, "Today"))).toEqual(["a"]);
      await h.click(h.$(".qx-day-card-head", cardFor(h, "Tomorrow"))!);
      expect(cardFor(h, "Tomorrow").querySelector(".qx-day-card-body")).toBeNull();
      await h.click(h.$(".qx-day-card-head", cardFor(h, "Tomorrow"))!);
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual(["b"]);
    });
  });

  describe("group headers in a day card", () => {
    const RULES = [
      { enabled: true, header: "Header 1", match: "#one" },
      { enabled: true, header: "Header 2", match: "#two" },
    ];
    const FILE = "- [ ] Task 1 #one 📅 2026-12-05\n- [ ] Task 2 #two 📅 2026-12-05\n- [ ] Task 3 📅 2026-12-05";
    const EXPECTED = ["# Header 1", "Task 1", "# Header 2", "Task 2", "# Other", "Task 3"];
    const items = (body: Element | null) =>
      [...(body?.children || [])].filter((el) => !el.classList.contains("qx-addrow")).map((el) =>
        el.classList.contains("qx-task-group-head") ? `# ${text(el)}` : text(el.querySelector(":scope > .qx-task-line .qx-title-text"))
      );

    // @tg: verifies:: [[openspec:planning-boards#Group headers in a day card#Headers in a day card]]
    it("shows group headers in today's card in My day, My week and My month", async () => {
      const h = await setup({ files: { Home: FILE }, settings: { sortMode: "manual", groupTasks: "rules", groupingRules: RULES } });
      expect(items(cardFor(h, "Today").querySelector(".qx-day-card-body"))).toEqual(EXPECTED);
      await h.click(h.railItem("My week"));
      expect(items(cardFor(h, "(today)").querySelector(".qx-day-card-body"))).toEqual(EXPECTED);
      await h.click(h.railItem("My month"));
      expect(items(h.$(".qx-month-day-card[data-date='2026-12-05'] .qx-day-card-body"))).toEqual(EXPECTED);
    });

    // @tg: verifies:: [[openspec:planning-boards#Group headers in a day card#No headers without grouping]]
    it("shows no group headers without grouping", async () => {
      const h = await setup({ files: { Home: FILE }, settings: { sortMode: "manual", groupingRules: RULES } });
      expect(cardFor(h, "Today").querySelector(".qx-task-group-head")).toBeNull();
      for (let i = 0; i < 3; i++) await h.click(h.button("Groups"));
      expect(items(cardFor(h, "Today").querySelector(".qx-day-card-body"))).toEqual(EXPECTED);
    });
  });

  describe("shelved tasks card", () => {
    const shelf = (h: Harness) => cardFor(h, "Shelved tasks");

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#Shelved task leaves its day]]
    it("shows a shelved task in the card below the day cards instead of on its day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-19 [shelved::yes]" }, now: "2026-12-18T10:00" });
      expect(cardTitles(h)).toEqual(["Today · Dec 18 Fri", "Tomorrow · Dec 19 Sat", "In 2 days · Dec 20 Sun", "Shelved tasks"]);
      expect(bodyTitles(cardFor(h, "Today"))).toEqual(["a"]);
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual([]);
      expect(bodyTitles(shelf(h))).toEqual(["b"]);
      expect(text(shelf(h).querySelector(".qx-col-count"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#Any date]]
    it("shows shelved tasks whatever their date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📑\n- [ ] b 📅 2026-11-01 📑\n- [ ] c 📅 2027-03-01 📑" }, settings: { sortMode: "manual" } });
      expect(bodyTitles(shelf(h)).sort()).toEqual(["a", "b", "c"]);
      expect(bodyTitles(cardFor(h, "Today"))).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#No shelved tasks]]
    it("shows no shelf card while no task is shelved", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      expect(cardTitles(h)).not.toContain("Shelved tasks");
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#Collapse the shelf]]
    it("collapses and expands the shelf card", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📑" } });
      await h.click(h.$(".qx-day-card-head", shelf(h))!);
      expect(shelf(h).querySelector(".qx-day-card-body")).toBeNull();
      await h.click(h.$(".qx-day-card-head", shelf(h))!);
      expect(bodyTitles(shelf(h))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card]]
    it("filters the shelf by search and Hide completed", async () => {
      const h = await setup({
        files: { Home: "- [ ] apple 📑\n- [ ] pear 📑\n- [x] plum ✅ 2026-12-01 📑" },
        settings: { hideDoneByView: { tasks: true, plan: true, month: false } },
      });
      expect(bodyTitles(shelf(h)).sort()).toEqual(["apple", "pear"]);
      expect(text(shelf(h).querySelector(".qx-col-count"))).toBe("2");
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#Shelf in My week]]
    it("shows the shelf below the days of My week, with the same collapsed state", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-19 [shelved::yes]" }, now: "2026-12-18T10:00" });
      await h.click(h.railItem("My week"));
      expect(cardTitles(h).at(-1)).toBe("Shelved tasks");
      expect(cardTitles(h).at(-2)).toContain("Sun");
      expect(bodyTitles(cardFor(h, "Dec 18"))).toEqual(["a"]);
      expect(bodyTitles(cardFor(h, "Dec 19"))).toEqual([]);
      expect(bodyTitles(shelf(h))).toEqual(["b"]);
      await h.click(h.$(".qx-day-card-head", shelf(h))!);
      await h.click(h.railItem("My day"));
      expect(shelf(h).querySelector(".qx-day-card-body")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#Other boards]]
    it("shows a shelved task as usual in its list and in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-05 [shelved::yes]" } });
      await h.click(h.railItem("Home"));
      expect(h.queryRow("b")).not.toBeNull();
      expect(cardTitles(h)).not.toContain("Shelved tasks");
      await h.click(h.railItem("My month"));
      expect(h.queryRow("b")).not.toBeNull();
      expect(cardTitles(h)).not.toContain("Shelved tasks");
    });
  });

  describe("shelving from My day and My week", () => {
    const shelf = (h: Harness) => cardFor(h, "Shelved tasks");
    const line = (row: Element) => row.querySelector(":scope > .qx-task-line")!;

    // @tg: verifies:: [[openspec:planning-boards#Shelving from My day and My week#Move to shelf]]
    // @tg: verifies:: [[openspec:planning-boards#Shelving from My day and My week]]
    it("offers Move to shelf below Move to tomorrow and moves the task to the shelf", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.contextmenu(line(h.row("a", cardFor(h, "Today"))));
      const titles = h.menu.titles();
      expect(titles[titles.indexOf("Move to tomorrow") + 1]).toBe("Move to shelf");
      await h.chooseMenu("Move to shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [shelved::yes]"]);
      expect(bodyTitles(cardFor(h, "Today"))).toEqual([]);
      expect(bodyTitles(shelf(h))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelving from My day and My week#Move out of shelf]]
    it("takes a task out of the shelf back onto its day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06 📑" }, settings: { emojiFields: EMOJIS } });
      await h.contextmenu(line(h.row("a", shelf(h))));
      expect(h.menu.titles()).not.toContain("Move to shelf");
      await h.chooseMenu("Move out of shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06"]);
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual(["a"]);
      expect(cardTitles(h)).not.toContain("Shelved tasks");
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelving from My day and My week#Shelve in My week]]
    it("moves a task of My week to the shelf below the week", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06" } });
      await h.click(h.railItem("My week"));
      await h.contextmenu(line(h.row("a", cardFor(h, "Dec 6"))));
      const titles = h.menu.titles();
      expect(titles[titles.indexOf("Move to tomorrow") + 1]).toBe("Move to shelf");
      await h.chooseMenu("Move to shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [shelved::yes]"]);
      expect(bodyTitles(cardFor(h, "Dec 6"))).toEqual([]);
      expect(bodyTitles(shelf(h))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelving from My day and My week#Only in My day and My week]]
    it("offers no Move to shelf in other boards or for subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] sub" } });
      if (!h.queryRow("sub")) await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.contextmenu(line(h.row("sub")));
      expect(h.menu.titles()).toContain("Move to tomorrow");
      expect(h.menu.titles()).not.toContain("Move to shelf");
      await h.click(h.railItem("My month"));
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).not.toContain("Move to shelf");
      await h.click(h.railItem("Home"));
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).not.toContain("Move to shelf");
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelving from My day and My week#Shelve a selection]]
    it("shelves and unshelves a batch selection", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-06" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "b"]) await h.click(line(h.row(t)));
      await h.click(h.button("Shelve", h.$(".qx-batchbar")!));
      expect(h.notices.at(-1)).toBe("Moved 2 tasks to the shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [shelved::yes]", "- [ ] b 📅 2026-12-06 [shelved::yes]"]);
      expect(bodyTitles(shelf(h)).sort()).toEqual(["a", "b"]);

      await h.click(h.button("Unshelve", h.$(".qx-batchbar")!));
      expect(h.notices.at(-1)).toBe("Moved 2 tasks out of the shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-06"]);

      await h.click(h.railItem("My week"));
      await h.click(line(h.row("a")));
      await h.click(h.button("Shelve", h.$(".qx-batchbar")!));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-05 [shelved::yes]");
    });
  });

  describe("day progress bar", () => {
    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Expand the done list]]
    it("reads 1/4 (25%) and lists the completed task after a click", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05\n- [x] done 📅 2026-12-05 ✅ 2026-12-05" } });
      const prog = h.$(".qx-day-progress")!;
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/4 (25%)");
      expect(prog.getAttribute("aria-label")).toContain("Today · Dec 5 Sat");
      expect(h.$(".qx-day-done-list")!.classList).toContain("is-hidden");
      await h.click(prog);
      expect(h.$(".qx-day-done-list")!.classList).not.toContain("is-hidden");
      expect(h.$$(".qx-day-done-title").map(text)).toEqual(["done"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Failed tasks are left out of the total]]
    it("leaves a failed task out of the total and lists it with the completed one", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [-] f 📅 2026-12-05 ❌ 2026-12-05\n- [x] d 📅 2026-12-05 ✅ 2026-12-05" } });
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/3 (33%)");
      await h.click(h.$(".qx-day-progress")!);
      expect(h.$$(".qx-day-done-title").map(text).sort()).toEqual(["d", "f"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Multi-day task that continues]]
    it("leaves an open multi-day task that continues after today out of the total, but shows its row", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 🛫 2026-12-20 📅 2026-12-22" }, now: "2026-12-21T10:00" });
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/1 (100%)");
      expect(bodyTitles(cardFor(h, "Today"))).toContain("b");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Multi-day task on its last day]]
    it("counts an open multi-day task on its last day", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-22 ✅ 2026-12-22\n- [ ] b 🛫 2026-12-20 📅 2026-12-22" }, now: "2026-12-22T10:00" });
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/2 (50%)");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Tooltip]]
    it("ends the tooltip with the number of completed tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05\n- [x] d 📅 2026-12-05 ✅ 2026-12-05" } });
      expect(h.$(".qx-day-progress")!.getAttribute("aria-label")!.endsWith("1 out of 4 tasks completed (25%)")).toBe(true);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Keyboard toggle]]
    it("toggles the list with Enter and Space", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [-] f 📅 2026-12-05 ❌ 2026-12-05\n- [x] d 📅 2026-12-05 ✅ 2026-12-05" } });
      const prog = h.$(".qx-day-progress")!;
      await h.press("Enter", {}, prog);
      expect(prog.getAttribute("aria-expanded")).toBe("true");
      expect(h.$$(".qx-day-done-title").map(text).sort()).toEqual(["d", "f"]);
      await h.press(" ", {}, prog);
      expect(prog.getAttribute("aria-expanded")).toBe("false");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Open a done task]]
    it("opens a done task in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [-] f 📅 2026-12-05 ❌ 2026-12-05\n- [x] d 📅 2026-12-05 ✅ 2026-12-05" } });
      await h.press(" ", {}, h.$(".qx-day-progress")!);
      await h.click(h.byText(".qx-day-done-item", /^.*f/));
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("f");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Only on the first card]]
    it("shows the bar only on the first card", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-06\n- [ ] c 📅 2026-12-07" } });
      expect(cards(h)).toHaveLength(3);
      expect(cards(h).map((c) => !!c.querySelector(".qx-day-progress"))).toEqual([true, false, false]);
    });
  });

  describe("scrolling to today", () => {
    /** Board 500 px high; today's card `cardHeight` px high, 1000 px below the top of the board's content */
    function fakeBoardLayout(cardHeight: number) {
      const proto = HTMLElement.prototype;
      const rect = vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        const board = this.closest<HTMLElement>(".qx-board");
        const at = (top: number, height: number) => ({ top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON() {} }) as DOMRect;
        if (this.matches(".qx-board")) return at(0, 500);
        if (this.matches(".qx-day-card.is-today") && board) return at(1000 - board.scrollTop, cardHeight);
        return at(0, 0);
      });
      Object.defineProperty(proto, "clientHeight", {
        configurable: true,
        get(this: HTMLElement) {
          return this.matches(".qx-board") ? 500 : 0;
        },
      });
      return () => {
        rect.mockRestore();
        delete (proto as { clientHeight?: number }).clientHeight; // back to Element.prototype's getter
      };
    }

    // @tg: verifies:: [[openspec:planning-boards#Scrolling to today#Scroll to today]]
    it("centers today's card in My week when it fits", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-06T10:00" });
      const restore = fakeBoardLayout(200);
      try {
        await h.click(h.railItem("My week"));
        expect(h.$(".qx-board")!.scrollTop).toBe(850); // 1000 - (500 - 200) / 2
      } finally {
        restore();
      }
    });

    // @tg: verifies:: [[openspec:planning-boards#Scrolling to today]]
    it("lays out the rows of today's card and the cards above it for real until two frames after measuring", async () => {
      const h = await setup({ files: { Home: "- [ ] before 📅 2026-12-01\n- [ ] on today 📅 2026-12-03\n- [ ] after 📅 2026-12-05" }, now: "2026-12-03T10:00", settings: { autoPostpone: false } });
      const restore = fakeBoardLayout(200);
      try {
        await h.click(h.railItem("My week"));
        const cv = (title: string) => h.row(title).querySelector<HTMLElement>(".qx-task-line")!.style.contentVisibility;
        expect([cv("before"), cv("on today"), cv("after")]).toEqual(["visible", "visible", ""]);
        await vi.advanceTimersByTimeAsync(50);
        expect([cv("before"), cv("on today"), cv("after")]).toEqual(["", "", ""]);
      } finally {
        restore();
      }
    });

    // @tg: verifies:: [[openspec:planning-boards#Scrolling to today#Tall today card]]
    it("puts the top of a tall today card at the top of the board in My day, also when it is already open", async () => {
      const h = await setup({ files: { Home: "" } });
      const restore = fakeBoardLayout(800);
      try {
        await h.click(h.railItem("My day"));
        const board = h.$(".qx-board")!;
        expect(board.scrollTop).toBe(1000);
        board.scrollTop = 0;
        await h.click(h.railItem("My day"));
        expect(board.scrollTop).toBe(1000);
      } finally {
        restore();
      }
    });

    // @tg: verifies:: [[openspec:planning-boards#Scrolling to today#Today not shown]]
    it("does not scroll when the week shown has no today card", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(h.railItem("My week"));
      await h.click(navBtn(h, "›"));
      const restore = fakeBoardLayout(200);
      try {
        const board = h.$(".qx-board")!;
        board.scrollTop = 0;
        await h.click(h.railItem("My week"));
        expect(board.scrollTop).toBe(0);
      } finally {
        restore();
      }
    });
  });

  describe("My week", () => {
    // @tg: verifies:: [[openspec:planning-boards#Shown day of each board#Moving My week leaves My day]]
    it("keeps the day of My day while My week is moved, and the other way round", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00" });
      await h.click(h.railItem("My week"));
      await h.click(navBtn(h, "›"));
      expect(cardTitles(h)[0]).toBe("Mon · Dec 21");
      await h.click(h.railItem("My day"));
      expect(cardTitles(h)[0]).toBe("Today · Dec 18 Fri");
      await h.click(navBtn(h, "›"));
      await h.click(navBtn(h, "›"));
      await h.click(h.railItem("My week"));
      expect([cardTitles(h)[0], cardTitles(h)[6]]).toEqual(["Mon · Dec 21", "Sun · Dec 27"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day cards#Collapse a card of My week]]
    it("collapses and expands a card of My week, apart from My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-16\n- [ ] b 📅 2026-12-17" }, now: "2026-12-15T10:00" });
      await h.click(h.railItem("My week"));
      const head = () => h.$(".qx-day-card-head", cardFor(h, "Dec 16"))!;
      await h.click(head());
      expect(cardFor(h, "Dec 16").querySelector(".qx-day-card-body")).toBeNull();
      expect(text(cardFor(h, "Dec 16").querySelector(".qx-col-count"))).toBe("1");
      expect(bodyTitles(cardFor(h, "Dec 17"))).toEqual(["b"]);
      await h.click(h.railItem("My day"));
      expect(bodyTitles(cardFor(h, "Dec 16"))).toEqual(["a"]);
      await h.click(h.railItem("My week"));
      await h.click(head());
      expect(bodyTitles(cardFor(h, "Dec 16"))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My week#Week starts on Monday]]
    it("shows Monday 2026-11-30 to Sunday 2026-12-06 on Sunday 2026-12-06", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-06T10:00" });
      await h.click(h.railItem("My week"));
      expect(cardTitles(h)).toEqual([
        "Mon · Nov 30",
        "Tue · Dec 1",
        "Wed · Dec 2",
        "Thu · Dec 3",
        "Fri · Dec 4",
        "Sat · Dec 5",
        "Sun · Dec 6 (today)",
      ]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Week report#Report of the shown week]]
    // @tg: verifies:: [[openspec:statistics-and-reports#Weekly report#Report of an earlier week]]
    it("copies the report of the shown week from Report, in both layouts", async () => {
      const h = await setup({ files: { Home: "- [x] Draft ✅ 2026-12-09\n- [x] Review ✅ 2026-12-15\n- [ ] Plan 📅 2026-12-16" }, now: "2026-12-18T10:00", settings: { autoPostpone: false } });
      await h.click(h.railItem("My week"));
      await h.click(navBtn(h, "‹"));
      await h.click(h.button("Report"));
      const report = h.clipboard.text;
      expect(report.split("\n")[0]).toBe("## Weekly report · 2026-12-07 ~ 2026-12-13");
      expect(report).toContain("  - [x] Draft (2026-12-09)");
      expect(report).toContain("- [ ] [Home] Plan (2026-12-16)");
      expect(report).not.toContain("Review");
      expect(h.notices.at(-1)).toBe("Weekly report copied to clipboard");
      await h.click(h.button("List"));
      await h.click(navBtn(h, "This week"));
      await h.click(h.button("Report"));
      expect(h.clipboard.text.split("\n")[0]).toBe("## Weekly report · 2026-12-14 ~ 2026-12-20");
    });

    // @tg: verifies:: [[openspec:planning-boards#My week]]
    it("moves by a week, counts open tasks and accepts drops", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" } });
      await h.click(h.railItem("My week"));
      expect(text(cardFor(h, "Dec 5").querySelector(".qx-col-count"))).toBe("2");
      await h.drag(h.row("a"), cardFor(h, "Dec 3"));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-03");
      await h.click(navBtn(h, "›"));
      expect(cardTitles(h)[0]).toBe("Mon · Dec 7");
      await h.click(navBtn(h, "This week"));
      expect(cardTitles(h)[0]).toBe("Mon · Nov 30");
      await h.click(h.$$(".qx-sec-add-btn", cardFor(h, "Dec 2")).at(-1)!);
      expect(dateInputs(h)[1].value).toBe("2026-12-02");
    });

    // @tg: verifies:: [[openspec:planning-boards#My week#Navigate weeks]]
    it("shows the next week from Monday to Sunday after › and the current one after This week", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00", settings: { defaultSection: "week" } });
      const week = () => cards(h).map((c) => c.dataset.date);
      await h.click(navBtn(h, "›"));
      expect(week()).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
      await h.click(navBtn(h, "This week"));
      expect(week()).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My week#Day card in My week]]
    it("shows weekday, date, today marker, number of open tasks and + on today's card", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-18\n- [x] c 📅 2026-12-18 ✅ 2026-12-18" }, now: "2026-12-18T10:00", settings: { defaultSection: "week" } });
      const card = h.$(".qx-day-card[data-date='2026-12-18']")!;
      expect(text(card.querySelector(".qx-day-card-title"))).toBe("Fri · Dec 18 (today)");
      expect(text(card.querySelector(".qx-col-count"))).toBe("2");
      expect(card.querySelector(".qx-sec-add-btn")).not.toBeNull();
      expect(cardTitles(h).filter((t) => t.includes("(today)"))).toHaveLength(1);
    });
  });

  describe("My month heatmap", () => {
    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Heatmap level]]
    it("shows December 3 at level 3 with the tooltip for three completions", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-03\n- [x] b ✅ 2026-12-03\n- [x] c ✅ 2026-12-03" } });
      await h.click(h.railItem("My month"));
      const cell = hmCell(h, 3);
      expect(cell.classList).toContain("hm-3");
      expect(cell.getAttribute("aria-label")).toBe("2026-12-03: 3 done, 0 open");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap]]
    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Click a day]]
    it("shades 5 levels, marks open days, counts the month and its active days and changes the month", async () => {
      const lines = [
        "- [x] one ✅ 2026-12-01",
        "- [x] two ✅ 2026-12-02",
        "- [x] two ✅ 2026-12-02",
        ...Array.from({ length: 5 }, () => "- [x] five ✅ 2026-12-04"),
        "- [x] dated 📅 2026-12-07",
        "- [ ] open 📅 2026-12-09",
        "- [x] november ✅ 2026-11-15",
      ];
      const h = await setup({ files: { Home: lines.join("\n") } });
      await h.click(h.railItem("My month"));
      expect(text(h.$(".qx-title"))).toBe("Dec 2026");
      expect([1, 2, 3, 4, 7, 9].map((d) => hmCell(h, d).className.match(/hm-\d/)![0])).toEqual(["hm-1", "hm-2", "hm-0", "hm-4", "hm-1", "hm-0"]);
      expect(hmCell(h, 9).querySelector(".qx-hm-open-dot")).not.toBeNull();
      expect(hmCell(h, 7).querySelector(".qx-hm-open-dot")).toBeNull();
      expect(text(h.$(".qx-hm-stat"))).toBe("9 done this month");
      expect(text(h.$(".qx-hm-stat-sub"))).toBe("4 active days");
      expect(h.$$(".qx-hm-legend .qx-hm-leg-box")).toHaveLength(5);
      // weeks start on Monday: December 2026 starts on a Tuesday → one blank cell
      expect(h.$$(".qx-hm-cell.is-blank")).toHaveLength(1);

      await h.click(navBtn(h, "‹"));
      expect(text(h.$(".qx-title"))).toBe("Nov 2026");
      expect(text(h.$(".qx-hm-stat"))).toBe("1 done this month");
      await h.click(navBtn(h, "This month"));
      expect(text(h.$(".qx-title"))).toBe("Dec 2026");
      await h.click(hmCell(h, 20));
      expect(hmCell(h, 20).classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Heatmap levels]]
    it("shades days with 1, 2, 4 and 6 completed tasks at levels 1 to 4", async () => {
      const done = (n: number, day: string) => Array.from({ length: n }, (_, i) => `- [x] t${i} ✅ 2026-12-${day}`);
      const h = await setup({ files: { Home: [...done(1, "01"), ...done(2, "02"), ...done(4, "04"), ...done(6, "05")].join("\n") }, settings: { defaultSection: "month" } });
      const level = (d: number) => hmCell(h, d).className.match(/hm-(\d)/)![1];
      expect([1, 2, 4, 5].map(level)).toEqual(["1", "2", "3", "4"]);
      const others = Array.from({ length: 31 }, (_, i) => i + 1).filter((d) => ![1, 2, 4, 5].includes(d));
      expect(new Set(others.map(level))).toEqual(new Set(["0"]));
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Open dot]]
    it("marks a day with an open task with a dot and counts it in the tooltip", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-22" }, settings: { defaultSection: "month" } });
      expect(h.$$(".qx-hm-cell .qx-hm-open-dot")).toHaveLength(1);
      expect(hmCell(h, 22).querySelector(".qx-hm-open-dot")).not.toBeNull();
      expect(hmCell(h, 22).getAttribute("aria-label")).toBe("2026-12-22: 0 done, 1 open");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Month summary]]
    it("counts the completed tasks and active days of the month above a legend from Less to More", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-03\n- [x] b ✅ 2026-12-03\n- [x] c ✅ 2026-12-03\n- [x] d ✅ 2026-12-10" }, settings: { defaultSection: "month" } });
      expect(text(h.$(".qx-hm-stat"))).toBe("4 done this month");
      expect(text(h.$(".qx-hm-stat-sub"))).toBe("2 active days");
      expect(text(h.$(".qx-hm-legend"))).toMatch(/^Less\s*More$/);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Counted on the completion date]]
    it("counts a completed task on its completion date, or on its date without one", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-01 ✅ 2026-12-04\n- [x] b 📅 2026-12-06" }, settings: { defaultSection: "month" } });
      expect([1, 4, 6].map((d) => hmCell(h, d).getAttribute("aria-label"))).toEqual([
        "2026-12-01: 0 done, 0 open",
        "2026-12-04: 1 done, 0 open",
        "2026-12-06: 1 done, 0 open",
      ]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Weeks start on Monday]]
    it("starts the weeks of the calendar on Monday", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "month" } });
      expect(h.$$(".qx-hm-wd").map(text)[0]).toMatch(/^M/);
      expect(h.$$(".qx-hm-wd")).toHaveLength(7);
      const cells = h.$$(".qx-hm-cell");
      expect(cells.findIndex((c) => text(c.querySelector(".qx-hm-num")) === "1") % 7).toBe(1);
      // December 7, a Monday
      expect(cells.indexOf(hmCell(h, 7)) % 7).toBe(0);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month heatmap#Change the month]]
    it("shows the next month after › and the current one after This month", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "month" } });
      expect(text(h.$(".qx-title"))).toBe("Dec 2026");
      await h.click(navBtn(h, "›"));
      expect(text(h.$(".qx-title"))).toBe("Jan 2027");
      expect(hmCell(h, 1).getAttribute("aria-label")).toBe("2027-01-01: 0 done, 0 open");
      await h.click(navBtn(h, "This month"));
      expect(text(h.$(".qx-title"))).toBe("Dec 2026");
    });
  });

  describe("My month day stream", () => {
    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Free day]]
    it("shows the selected day without tasks as Free", async () => {
      const h = await setup({ files: { Home: "- [ ] x 📅 2026-12-01" }, settings: { autoPostpone: false } });
      await h.click(h.railItem("My month"));
      const card = h.$(".qx-month-day-card[data-date='2026-12-05']")!;
      expect(card.classList).toContain("is-active-day");
      expect(text(card.querySelector(".qx-col-count"))).toBe("Free");
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Overdue tasks in My month]]
    it("lists an overdue task on its own day only", async () => {
      const h = await setup({ files: { Home: "- [ ] late 📅 2026-12-02" }, settings: { autoPostpone: false } });
      await h.click(h.railItem("My month"));
      const card = (d: string) => h.$(`.qx-month-day-card[data-date='${d}']`)!;
      expect(h.$$(".qx-task-title", card("2026-12-02")).map(text)).toEqual(["late"]);
      expect(h.$$(".qx-task-title", card("2026-12-05"))).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream]]
    it("lists days with tasks and the days around the selected one, with done/open badges", async () => {
      const h = await setup({
        files: { Home: "- [x] fin 📅 2026-12-01 ✅ 2026-12-10\n- [ ] trip 🛫 2026-12-14 📅 2026-12-15\n- [ ] begin 🛫 2026-12-20\n- [ ] due 📅 2026-12-10" },
        settings: { hideDoneByView: { tasks: true, plan: true, month: false } },
      });
      await h.click(h.railItem("My month"));
      const dates = h.$$(".qx-month-day-card").map((c) => c.dataset.date);
      expect(dates).toEqual(["2026-12-01", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-10", "2026-12-14", "2026-12-15", "2026-12-20"]);
      const card = (d: string) => h.$(`.qx-month-day-card[data-date='${d}']`)!;
      expect(text(card("2026-12-10").querySelector(".qx-col-count"))).toBe("1 done · 1 open");
      expect(text(card("2026-12-14").querySelector(".qx-col-count"))).toBe("1 open");
      expect(h.titles(card("2026-12-10")).sort()).toEqual(["due", "fin"]);
      await h.click(h.$$(".qx-sec-add-btn", card("2026-12-20")).at(-1)!);
      expect(dateInputs(h)[1].value).toBe("2026-12-20");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Days in the stream]]
    it("shows the days with tasks, the selected day and the days beside it", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "month" } });
      await h.click(hmCell(h, 20));
      expect(streamDates(h)).toEqual(["2026-12-05", "2026-12-19", "2026-12-20", "2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Placement in the stream]]
    it("lists completed tasks on their planned day and their completion date, multi-day tasks on each day and start-only tasks on their start date", async () => {
      const h = await setup({
        files: { Home: "- [x] fin 📅 2026-12-02 ✅ 2026-12-04\n- [ ] trip 🛫 2026-12-08 📅 2026-12-10\n- [ ] begin 🛫 2026-12-12" },
        settings: { defaultSection: "month" },
      });
      const days = (title: string) => streamDates(h).filter((d) => h.titles(streamCard(h, d)).includes(title));
      expect(days("fin")).toEqual(["2026-12-02", "2026-12-04"]);
      expect(days("trip")).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]);
      expect(days("begin")).toEqual(["2026-12-12"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Card badges]]
    it("counts done and open tasks on a card, and only open ones on a card without completed tasks", async () => {
      const h = await setup({
        files: { Home: "- [x] a ✅ 2026-12-03\n- [x] b ✅ 2026-12-03\n- [ ] c 📅 2026-12-03\n- [ ] d 📅 2026-12-04" },
        settings: { defaultSection: "month", autoPostpone: false },
      });
      const badge = (d: string) => text(streamCard(h, d).querySelector(".qx-col-count"));
      expect(badge("2026-12-03")).toBe("2 done · 1 open");
      expect(badge("2026-12-04")).toBe("1 open");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Card of a day whose task was done later]]
    it("counts a task done later on its completion day only", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-02 ✅ 2026-12-04" }, settings: { defaultSection: "month" } });
      const badge = (d: string) => text(streamCard(h, d).querySelector(".qx-col-count"));
      expect([badge("2026-12-02"), badge("2026-12-04")]).toEqual(["0 done", "1 done"]);
      expect(h.titles(streamCard(h, "2026-12-02"))).toEqual(["a"]);
      expect([2, 4].map((d) => hmCell(h, d).classList.contains("hm-1"))).toEqual([false, true]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#New task from a stream card]]
    it("opens New task with the date of the stream card whose + is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" }, settings: { defaultSection: "month" } });
      await h.click(streamCard(h, "2026-12-09").querySelector(".qx-sec-add-btn")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-09");
    });
  });

  describe("My month selection", () => {
    // @tg: verifies:: [[openspec:planning-boards#My month selection#Select a day]]
    it("scrolls the stream to the card of December 20 without scrolling the calendar", async () => {
      const h = await setup({ files: { Home: "- [ ] x 📅 2026-12-20" } });
      await h.click(h.railItem("My month"));
      const scrolls: unknown[] = [];
      const proto = HTMLElement.prototype as unknown as { scrollTo: (o: unknown) => void };
      const orig = proto.scrollTo;
      const intoView = vi.spyOn(Element.prototype, "scrollIntoView");
      proto.scrollTo = function (this: HTMLElement, o: unknown) {
        scrolls.push([this.className, o]);
      };
      try {
        await h.click(hmCell(h, 20));
      } finally {
        proto.scrollTo = orig;
      }
      expect(scrolls.some(([cls]) => String(cls).includes("qx-month-stream"))).toBe(true);
      expect(intoView).not.toHaveBeenCalled();
      intoView.mockRestore();
      expect(h.$(".qx-month-day-card[data-date='2026-12-20']")!.classList).toContain("is-active-day");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month selection]]
    // @tg: verifies:: [[openspec:planning-boards#My month selection#Completed only limits the stream]]
    it("limits the stream to completed tasks with Completed only", async () => {
      const h = await setup({ files: { Home: "- [x] done ✅ 2026-12-05\n- [-] failed 📅 2026-12-05 ❌ 2026-12-05\n- [ ] open 📅 2026-12-05" } });
      await h.click(h.railItem("My month"));
      await h.change(h.$(".qx-header .qx-toggle input") as HTMLInputElement, true);
      expect(h.titles(h.$(".qx-month-day-card[data-date='2026-12-05']")!)).toEqual(["done"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#My month selection#Calendar does not scroll]]
    it("scrolls the selected card to the middle of the stream and leaves the calendar's scroll position", async () => {
      const h = await setup({ files: { Home: "- [ ] x 📅 2026-12-20" }, settings: { defaultSection: "month" } });
      const panel = h.$(".qx-hm-panel")!;
      panel.scrollTop = 40;
      const proto = HTMLElement.prototype;
      // jsdom has no layout: the stream is 500 px high, the card of December 20 is 100 px high and 1000 px below its top
      const stub = (name: string, get: (el: HTMLElement) => number) =>
        Object.defineProperty(proto, name, { configurable: true, get(this: HTMLElement) { return get(this); } });
      const own = (["offsetTop", "offsetHeight", "clientHeight"] as const).map((n) => [n, Object.getOwnPropertyDescriptor(proto, n)] as const);
      stub("offsetTop", (el) => (el.dataset.date === "2026-12-20" ? 1000 : 0));
      stub("offsetHeight", (el) => (el.dataset.date === "2026-12-20" ? 100 : 0));
      stub("clientHeight", (el) => (el.matches(".qx-month-stream") ? 500 : 0));
      try {
        await h.click(hmCell(h, 20));
      } finally {
        // clientHeight goes back to Element.prototype's getter
        for (const [n, d] of own) d ? Object.defineProperty(proto, n, d) : delete (proto as unknown as Record<string, unknown>)[n];
      }
      expect(h.$(".qx-month-stream")!.scrollTop).toBe(800); // 1000 - (500 - 100) / 2
      expect(h.$(".qx-hm-panel")).toBe(panel);
      expect(panel.scrollTop).toBe(40);
    });
  });

  describe("month reports and drops", () => {
    // @tg: verifies:: [[openspec:planning-boards#Month reports and drops#Drop on a calendar day]]
    it("reschedules a task dropped on December 20 with a notice", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.railItem("My month"));
      await h.drag(h.row("a"), hmCell(h, 20));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-20 [postponed::15]"]);
      expect(h.notices.at(-1)).toMatch(/^Rescheduled to /);
    });

    // @tg: verifies:: [[openspec:planning-boards#Month reports and drops]]
    // @tg: verifies:: [[openspec:planning-boards#Month reports and drops#Monthly report]]
    it("accepts drops on stream cards and copies the shown month's report", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [x] fin ✅ 2026-11-12" } });
      await h.click(h.railItem("My month"));
      await h.drag(h.row("a"), h.$(".qx-month-day-card[data-date='2026-12-06']")!);
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-06 [postponed::1]");
      await h.click(navBtn(h, "‹"));
      await h.click(h.byText(".qx-header button", /Report/));
      expect(h.clipboard.text).toContain("fin");
      expect(h.notices.at(-1)).toBe("Report for Nov 2026 copied to clipboard");
    });
  });

  describe("schedule timeline", () => {
    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Untimed task]]
    it("lists a task without time under All day / no time", async () => {
      const h = await setup({ files: { Home: "- [ ] untimed 📅 2026-12-05\n- [ ] timed 📅 2026-12-05 ⏰ 10:00" } });
      await h.click(h.railItem("Schedule"));
      const allDay = h.$(".qx-timeline-allday")!;
      expect(text(allDay.querySelector(".qx-timeline-allday-head > span"))).toBe("All day / no time");
      expect(text(allDay.querySelector(".qx-timeline-allday-head .qx-col-count"))).toBe("1");
      expect(h.titles(allDay)).toEqual(["untimed"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Early task]]
    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Late task]]
    it("shows a 06:30 task in the 07:00 row with its time", async () => {
      const h = await setup({ files: { Home: "- [ ] early 📅 2026-12-05 ⏰ 06:30\n- [ ] late 📅 2026-12-05 ⏰ 23:45" } });
      await h.click(h.railItem("Schedule"));
      const ev = tlRow(h, "07:00").querySelector(".qx-tl-event")!;
      expect(text(ev.querySelector(".qx-tl-time"))).toBe("06:30");
      expect(text(ev.querySelector(".qx-tl-title"))).toBe("early");
      expect(text(tlRow(h, "23:00").querySelector(".qx-tl-time"))).toBe("23:45");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline]]
    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Hours of the timeline]]
    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Sorted by time]]
    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Navigate days]]
    it("shows hours 07:00 to 23:00 for one day, sorts events by time in their list's color, and navigates by day", async () => {
      const h = await setup({
        files: { Work: "- [ ] b 📅 2026-12-05 ⏰ 10:45\n- [ ] a 📅 2026-12-05 ⏰ 10:05\n- [ ] next 📅 2026-12-06 ⏰ 08:00" },
        settings: { listColors: { Work: "green" } },
      });
      await h.click(h.railItem("Schedule"));
      expect(h.$$(".qx-tl-label").map(text)).toEqual(Array.from({ length: 17 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`));
      const evs = tlRow(h, "10:00").querySelectorAll(".qx-tl-event");
      expect([...evs].map((e) => text(e.querySelector(".qx-tl-title")))).toEqual(["a", "b"]);
      expect(evs[0].classList).toContain("c-green");
      expect(evs[0].querySelector(".qx-circle")).not.toBeNull();
      expect(text(h.$(".qx-timeline-date"))).toContain("2026-12-05");

      await h.click(navBtn(h, "›"));
      expect(text(h.$(".qx-timeline-date"))).toContain("2026-12-06");
      expect(text(tlRow(h, "08:00").querySelector(".qx-tl-title"))).toBe("next");
      await h.click(navBtn(h, "Today"));
      expect(text(h.$(".qx-timeline-date"))).toContain("2026-12-05");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Event appearance]]
    it("shows an event with a circle, its time and its title in its list's color", async () => {
      const h = await setup({ files: { Work: "- [ ] Standup 📅 2026-12-05 ⏰ 09:30" }, settings: { defaultSection: "schedule", listColors: { Work: "#e11d48" } } });
      const ev = tlRow(h, "09:00").querySelector<HTMLElement>(".qx-tl-event")!;
      expect(ev.querySelector(".qx-circle")).not.toBeNull();
      expect(text(ev.querySelector(".qx-tl-time"))).toBe("09:30");
      expect(text(ev.querySelector(".qx-tl-title"))).toBe("Standup");
      expect(ev.style.getPropertyValue("--qx-c")).toBe("#e11d48");
    });
  });

  describe("current time in the schedule", () => {
    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks in the schedule#Shelved task in its hour]]
    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks in the schedule#Taken off the shelf]]
    it("marks shelved tasks with the shelf icon, in their hour and among the untimed ones", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 ⏰ 09:30 [shelved::yes]\n- [ ] b 📅 2026-12-05 ⏰ 10:00\n- [ ] c 📅 2026-12-05 [shelved::yes]" } });
      expect(h.$$(".qx-meta-shelved")).toHaveLength(0);
      await h.click(h.railItem("Schedule"));
      const event = (hour: string) => tlRow(h, hour).querySelector(".qx-tl-event")!;
      expect(text(event("09:00").querySelector(".qx-tl-title"))).toBe("a");
      expect(event("09:00").querySelector(".qx-meta-shelved")!.getAttribute("aria-label")).toBe("Shelved");
      expect(event("10:00").querySelector(".qx-meta-shelved")).toBeNull();
      expect(h.row("c").querySelector(".qx-meta-shelved")).not.toBeNull();
      await h.click(h.railItem("My day"));
      await h.contextmenu(h.row("a").querySelector(":scope > .qx-task-line")!);
      await h.chooseMenu("Move out of shelf");
      await h.click(h.railItem("Schedule"));
      expect(event("09:00").querySelector(".qx-meta-shelved")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Current time in the schedule#Current hour]]
    it("highlights the 14:00 row with a line halfway down and scrolls it into view", async () => {
      const spy = vi.spyOn(Element.prototype, "scrollIntoView");
      const h = await setup({ files: { Home: "" }, now: "2026-12-05T14:30" });
      await h.click(h.railItem("Schedule"));
      const row = tlRow(h, "14:00");
      expect(row.classList).toContain("is-now-hour");
      expect((row.querySelector(".qx-tl-nowline") as HTMLElement).style.top).toBe("50%");
      expect(h.$$(".qx-tl-row.is-now-hour")).toHaveLength(1);
      expect(spy.mock.contexts).toContain(row);
      spy.mockRestore();
    });

    // @tg: verifies:: [[openspec:planning-boards#Current time in the schedule]]
    // @tg: verifies:: [[openspec:planning-boards#Current time in the schedule#Other day]]
    it("shows no current hour on other days", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-05T14:30" });
      await h.click(h.railItem("Schedule"));
      expect(h.$(".qx-tl-nowline")).not.toBeNull();
      await h.click(navBtn(h, "›"));
      expect(h.$(".qx-tl-row.is-now-hour")).toBeNull();
      expect(h.$(".qx-tl-nowline")).toBeNull();
    });
  });

  describe("schedule interactions", () => {
    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Drag to schedule]]
    it("gives an untimed task dropped on 14:00 the shown date and ⏰ 14:00", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.railItem("Schedule"));
      await h.drag(h.row("a"), tlRow(h, "14:00").querySelector(".qx-tl-slot")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 14:00"]);
      expect(h.notices.at(-1)).toBe("Scheduled for 14:00");

    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions]]
    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Click an event]]
    it("opens New task for an empty slot, the drawer for an event and completes with its circle", async () => {
      const h = await setup({ files: { Home: "- [ ] ev 📅 2026-12-05 ⏰ 09:00" } });
      await h.click(h.railItem("Schedule"));
      await h.click(tlRow(h, "15:00").querySelector(".qx-tl-slot")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-05");
      expect(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=time]")!.value).toBe("15:00");
      h.modal.close();

      await h.click(tlRow(h, "09:00").querySelector(".qx-tl-title")!);
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("ev");
      await h.click(tlRow(h, "09:00").querySelector(".qx-tl-event .qx-circle")!);
      expect(h.lines("Home")).toEqual(["- [x] ev 📅 2026-12-05 ⏰ 09:00 ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Click an empty slot]]
    it("opens New task with the shown day and the hour of the clicked slot", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00", settings: { defaultSection: "schedule" } });
      await h.click(navBtn(h, "›"));
      await h.click(tlRow(h, "15:00").querySelector(".qx-tl-slot")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-19");
      expect(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=time]")!.value).toBe("15:00");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Complete from the timeline]]
    it("completes and reopens a task with the circle of its event", async () => {
      const h = await setup({ files: { Home: "- [ ] ev 📅 2026-12-05 ⏰ 09:00" }, settings: { defaultSection: "schedule", hideDoneByView: { tasks: false, plan: false, month: false } } });
      await h.click(h.$(".qx-tl-event .qx-circle")!);
      expect(h.lines("Home")).toEqual(["- [x] ev 📅 2026-12-05 ⏰ 09:00 ✅ 2026-12-05"]);
      await h.click(h.$(".qx-tl-event .qx-circle")!);
      expect(h.lines("Home")).toEqual(["- [ ] ev 📅 2026-12-05 ⏰ 09:00"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Empty slot while filtering]]
    it("presets the tag filter when a slot is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05" }, settings: { defaultSection: "schedule" } });
      h.ctx.activeTag = "work";
      h.ctx.render();
      await h.click(tlRow(h, "15:00").querySelector(".qx-tl-slot")!);
      expect(h.modal.contentEl.querySelector<HTMLInputElement>(".qx-add-tag-inp")!.value).toBe("#work");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Selected event]]
    it("steps through untimed tasks and events with the arrow keys and marks the selected event", async () => {
      const h = await setup({ files: { Home: "- [ ] Lunch 📅 2026-12-05 ⏰ 12:00\n- [ ] Standup 📅 2026-12-05 ⏰ 09:00\n- [ ] Read 📅 2026-12-05" }, settings: { defaultSection: "schedule" } });
      await h.press("ArrowDown", {}, h.root);
      expect(h.ctx.store.find(h.ctx.selectedId!)?.task.title).toBe("Read");
      await h.press("ArrowDown", {}, h.root);
      expect(h.$$(".qx-tl-event.is-selected .qx-tl-title").map(text)).toEqual(["Standup"]);
      await h.press("ArrowDown", {}, h.root);
      expect(h.$$(".qx-tl-event.is-selected .qx-tl-title").map(text)).toEqual(["Lunch"]);
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("Lunch");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions]]
    it("opens the focused event with Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] ev 📅 2026-12-05 ⏰ 09:00" }, settings: { defaultSection: "schedule" } });
      await h.press("Enter", {}, h.$<HTMLElement>(".qx-tl-event")!);
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("ev");
    });

    // @tg: verifies:: [[openspec:planning-boards#Task menu of a schedule event#Task menu of an event]]
    it("opens the task menu of an event on right-click and from its ⋯ button", async () => {
      const h = await setup({ files: { Home: "- [ ] Standup 📅 2026-12-05 ⏰ 09:30" }, settings: { defaultSection: "schedule" } });
      await h.contextmenu(h.$(".qx-tl-event")!);
      const titles = h.menu.titles();
      expect(titles).toContain("Delete");
      h.menu.hide();
      const more = h.$<HTMLElement>(".qx-tl-event .qx-tlb-more")!;
      expect(more.getAttribute("aria-label")).toBe("More options");
      await h.click(more);
      expect(h.menu.titles()).toEqual(titles);
    });

    // @tg: verifies:: [[openspec:planning-boards#Task menu of a schedule event#Long-press on an event]]
    it("opens the task menu of an event on a long-press on a touch device", async () => {
      const h = await setup({ files: { Home: "- [ ] Standup 📅 2026-12-05 ⏰ 09:30" }, settings: { defaultSection: "schedule" }, coarse: true });
      await h.touch(h.$<HTMLElement>(".qx-tl-event")!, { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(h.menu.titles()).toContain("Delete");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Open tasks counted]]
    it("counts only the open tasks without a time", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [x] b 📅 2026-12-05 ✅ 2026-12-05" }, settings: { defaultSection: "schedule", hideDoneByView: { tasks: false, plan: false, month: false } } });
      expect(h.titles(h.$(".qx-timeline-allday-body")!)).toEqual(["a", "b"]);
      expect(text(h.$(".qx-timeline-allday-head .qx-col-count"))).toBe("1");
    });
  });

  describe("planning board layouts", () => {
    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#Switch My week to the board]]
    it("shows a timeline of Monday to Sunday after clicking Board in My week, also after a restart", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "week" }, now: "2026-12-19T10:00" });
      expect(h.$(".qx-tlb")).toBeNull();
      await h.click(h.button("List", h.header));
      expect(tlDates(h)).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
      expect(h.$(".qx-day-card:not(.qx-shelf-card)")).toBeNull();
      expect(text(h.$(".qx-plan-layout-btn", h.header))).toBe("Board");
      expect(h.saved.weekLayout).toBe("board");
      await h.restart();
      expect(tlDates(h)).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#Switch back to the list]]
    it("shows the seven day cards again after clicking List, also after a restart", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD });
      await h.click(h.button("Board", h.header));
      expect(h.$(".qx-tlb")).toBeNull();
      expect(cards(h)).toHaveLength(7);
      expect(h.saved.weekLayout).toBe("list");
      await h.restart();
      expect(cards(h)).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#List layout by default]]
    it("shows day cards in My day and My week in a new installation", async () => {
      const h = await setup({ files: { Home: "" } });
      expect(cards(h)).toHaveLength(3);
      expect(h.$(".qx-tlb")).toBeNull();
      await h.click(h.railItem("My week"));
      expect(cards(h)).toHaveLength(7);
      expect(h.$(".qx-tlb")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#Each board keeps its own layout]]
    it("switches only My week, leaving My day and the kanban layout of All alone", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "week", boardLayout: "kanban" } });
      await h.click(h.button("List", h.header));
      expect(h.$(".qx-tlb")).not.toBeNull();
      await h.click(h.railItem("My day"));
      expect(h.$(".qx-tlb")).toBeNull();
      expect(cards(h)).toHaveLength(3);
      await h.click(h.railItem("All"));
      expect(h.$(".qx-col")).not.toBeNull();
      expect(h.saved).toMatchObject({ boardLayout: "kanban", weekLayout: "board", dayLayout: "list" });
    });

    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#Day span in the board]]
    it("has the columns of the day span in My day", async () => {
      const h = await setup({ files: { Home: "" }, settings: DAY_BOARD, now: "2026-12-19T10:00" });
      expect(tlDates(h)).toEqual(["2026-12-19", "2026-12-20", "2026-12-21"]);
      await h.click(h.byText(".qx-seg-btn", "7 days"));
      expect(tlDates(h)).toEqual(["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#Navigate in the board]]
    it("shows next week after › and this week again after This week", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      await h.click(navBtn(h, "›"));
      expect([tlDates(h)[0], tlDates(h)[6]]).toEqual(["2026-12-21", "2026-12-27"]);
      await h.click(navBtn(h, "This week"));
      expect([tlDates(h)[0], tlDates(h)[6]]).toEqual(["2026-12-14", "2026-12-20"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Planning board layouts#Batch mode after switching the layout]]
    it("hides batch mode in the board layout of My day and shows it again in the list", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.button("Batch", h.header));
      await h.click(h.$(".qx-task-line", h.row("a"))!);
      await h.click(h.button("List", h.header));
      expect(h.$(".qx-batchbar")).toBeNull();
      expect(h.$$(".qx-batch-chk")).toHaveLength(0);
      await h.click(h.button("Board", h.header));
      expect(h.$(".qx-batchbar")).not.toBeNull();
      expect(h.$$(".qx-task.is-selected")).toEqual([h.row("a")]);
    });
  });

  describe("timeline columns", () => {
    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Columns of My week]]
    it("heads seven columns by weekday and date and marks today's", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(tlHeads(h).map((c) => text(c.querySelector(".qx-tlb-head-title")))).toEqual([
        "Mon · Dec 14",
        "Tue · Dec 15",
        "Wed · Dec 16",
        "Thu · Dec 17",
        "Fri · Dec 18",
        "Sat · Dec 19",
        "Sun · Dec 20",
      ]);
      expect(h.$$(".qx-tlb-head.is-today").map((c) => c.dataset.date)).toEqual(["2026-12-19"]);
      expect(tlCell(h, "2026-12-19", 9).classList).toContain("is-today");
      expect(tlCell(h, "2026-12-18", 9).classList).not.toContain("is-today");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Column headings of My day]]
    it("heads the columns of My day Today, Tomorrow and In 2 days with their dates", async () => {
      const h = await setup({ files: { Home: "" }, settings: DAY_BOARD, now: "2026-12-19T10:00" });
      // A line may end only between the label and the date
      expect(tlHead(h, "2026-12-21").querySelector(".qx-tlb-head-title")!.textContent!.split(" ")).toEqual(["In\u00a02\u00a0days\u00a0·", "Dec\u00a021\u00a0Mon"]);
      expect(tlHeads(h).map((c) => text(c.querySelector(".qx-tlb-head-title")))).toEqual(["Today · Dec 19 Sat", "Tomorrow · Dec 20 Sun", "In 2 days · Dec 21 Mon"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Open count and new task]]
    it("shows the open count and opens New task with the day from +", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-16\n- [ ] b 📅 2026-12-16 ⏰ 10:00\n- [x] c 📅 2026-12-16 ✅ 2026-12-16" },
        settings: { ...WEEK_BOARD, hideDoneByView: { tasks: true, plan: false, month: false } },
        now: "2026-12-19T10:00",
      });
      expect(text(tlHead(h, "2026-12-16").querySelector(".qx-col-count"))).toBe("2");
      await h.click(tlHead(h, "2026-12-16").querySelector(".qx-sec-add-btn")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-16");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Hours of the board]]
    it("has one labeled row per hour from 07:00 to 23:00 across all columns", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD });
      expect(h.$$(".qx-tlb-label").map((l) => text(l))).toEqual(Array.from({ length: 17 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`));
      expect(h.$$(".qx-tlb-cell")).toHaveLength(17 * 7);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Overdue tasks on today]]
    it("shows an overdue task on its day and on today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-15 ⏰ 10:00" }, settings: { ...WEEK_BOARD, autoPostpone: false }, now: "2026-12-19T09:00" });
      expect(tlEvents(h, "2026-12-15", 10)).toEqual(["a"]);
      expect(tlEvents(h, "2026-12-19", 10)).toEqual(["a"]);
      expect(tlEvents(h, "2026-12-16", 10)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Search empties a column]]
    it("keeps a column whose tasks the search hides", async () => {
      const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-16" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "call");
      expect(tlHead(h, "2026-12-16")).not.toBeNull();
      expect(tlChips(h, "2026-12-16")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline columns#Hide completed]]
    it("shows a completed task only while Hide completed is off, marked as completed", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-16 ⏰ 09:00 ✅ 2026-12-16" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(tlEvents(h, "2026-12-16", 9)).toEqual([]);
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      expect(tlEvents(h, "2026-12-16", 9)).toEqual(["a"]);
      expect(tlItem(h, "a").classList).toContain("is-done");
    });
  });

  describe("all-day strip", () => {
    // @tg: verifies:: [[openspec:planning-boards#All-day strip#Untimed task]]
    it("shows an untimed task as a chip in its list's color with a circle", async () => {
      const h = await setup({ files: { Home: "- [ ] Taxes 📅 2026-12-18" }, settings: { ...WEEK_BOARD, listColors: { Home: "green" } }, now: "2026-12-19T10:00" });
      expect(tlChips(h, "2026-12-18")).toEqual(["Taxes"]);
      const chip = tlItem(h, "Taxes");
      expect(chip.classList).toContain("qx-tlb-chip");
      expect(chip.classList).toContain("c-green");
      expect(chip.querySelector(".qx-circle")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#All-day strip#More than three]]
    it("shows three chips and +2 more, all chips of all days after clicking it, and three again after Show less", async () => {
      const five = ["a", "b", "c", "d", "e"].map((t) => `- [ ] ${t} 📅 2026-12-19`).join("\n");
      const h = await setup({ files: { Home: `${five}\n- [ ] f 📅 2026-12-15\n- [ ] g 📅 2026-12-15\n- [ ] h 📅 2026-12-15\n- [ ] i 📅 2026-12-15` }, settings: { ...WEEK_BOARD, sortMode: "time" }, now: "2026-12-14T08:00" });
      expect(tlChips(h, "2026-12-19")).toHaveLength(3);
      const more = h.byText(".qx-tlb-more-chips", "+2 more", tlChipBox(h, "2026-12-19"));
      expect(h.$(".qx-tlb-less")).toBeNull();
      await h.click(more);
      expect(tlChips(h, "2026-12-19")).toHaveLength(5);
      expect(tlChips(h, "2026-12-15")).toHaveLength(4);
      expect(h.$(".qx-tlb-more-chips")).toBeNull();
      await h.click(h.byText(".qx-tlb-less", "Show less"));
      expect(tlChips(h, "2026-12-19")).toHaveLength(3);
      expect(text(tlChipBox(h, "2026-12-19").querySelector(".qx-tlb-more-chips"))).toBe("+2 more");
    });

    // @tg: verifies:: [[openspec:planning-boards#All-day strip#One column shows all]]
    it("shows all chips with one column", async () => {
      const five = ["a", "b", "c", "d", "e"].map((t) => `- [ ] ${t} 📅 2026-12-05`).join("\n");
      const h = await setup({ files: { Home: five }, settings: { ...DAY_BOARD, daySpan: 1 } });
      expect(tlChips(h, "2026-12-05")).toHaveLength(5);
      expect(h.$(".qx-tlb-more-chips")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#All-day strip#Manual order]]
    it("orders the chips by the day's order in Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] A 📅 2026-12-05 [order::2]\n- [ ] B 📅 2026-12-05 [order::1]" }, settings: { ...DAY_BOARD, sortMode: "manual" } });
      expect(tlChips(h, "2026-12-05")).toEqual(["B", "A"]);
    });
  });

  describe("multi-day bars", () => {
    // @tg: verifies:: [[openspec:planning-boards#Multi-day bars#Bar across three days]]
    it("shows one bar across Monday, Tuesday and Wednesday", async () => {
      const h = await setup({ files: { Home: "- [ ] Trip 🛫 2026-12-14 📅 2026-12-16" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(h.$$(".qx-tlb-bar")).toHaveLength(1);
      expect(barDates(h, "Trip")).toEqual(["2026-12-14", "2026-12-15", "2026-12-16"]);
      expect(tlChips(h, "2026-12-15")).toEqual([]);
      expect(tlBar(h, "Trip")!.classList).not.toContain("continues-before");
      expect(tlBar(h, "Trip")!.classList).not.toContain("continues-after");
    });

    // @tg: verifies:: [[openspec:planning-boards#Multi-day bars#Bar cut off at the edge]]
    it("shows that a bar continues after Sunday", async () => {
      const h = await setup({ files: { Home: "- [ ] Fair 🛫 2026-12-19 📅 2026-12-22" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(barDates(h, "Fair")).toEqual(["2026-12-19", "2026-12-20"]);
      expect(tlBar(h, "Fair")!.classList).toContain("continues-after");
      expect(tlBar(h, "Fair")!.classList).not.toContain("continues-before");
      expect(tlBar(h, "Fair")!.querySelector(".qx-tlb-cont")!.getAttribute("aria-label")).toBe("Continues after");
    });

    // @tg: verifies:: [[openspec:planning-boards#Multi-day bars#Bars and the chip limit]]
    it("does not count a bar toward the three chips of a day", async () => {
      const three = ["a", "b", "c"].map((t) => `- [ ] ${t} 📅 2026-12-14`).join("\n");
      const h = await setup({ files: { Home: `- [ ] Trip 🛫 2026-12-14 📅 2026-12-16\n${three}` }, settings: WEEK_BOARD, now: "2026-12-14T08:00" });
      expect(tlBar(h, "Trip")).toBeDefined();
      expect(tlChips(h, "2026-12-14")).toEqual(["a", "b", "c"]);
      expect(h.$(".qx-tlb-more-chips")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Multi-day bars#Multi-day task with a time]]
    it("shows a timed multi-day task in its hour on each day and not as a bar", async () => {
      const h = await setup({ files: { Home: "- [ ] Course 🛫 2026-12-14 📅 2026-12-16 ⏰ 09:00" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(h.$(".qx-tlb-bar")).toBeNull();
      expect(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"].map((d) => tlEvents(h, d, 9))).toEqual([["Course"], ["Course"], ["Course"], []]);
    });
  });

  describe("timeline hours", () => {
    // @tg: verifies:: [[openspec:planning-boards#Timeline hours#Event in its hour]]
    it("shows an event with circle, time and title in its list's color", async () => {
      const h = await setup({ files: { Work: "- [ ] Standup 📅 2026-12-15 ⏰ 09:30" }, settings: { ...WEEK_BOARD, listColors: { Work: "rose" } }, now: "2026-12-19T10:00" });
      const ev = tlItem(h, "Standup", tlCell(h, "2026-12-15", 9));
      expect(ev.classList).toContain("qx-tlb-event");
      expect(ev.classList).toContain("c-rose");
      expect(ev.querySelector(".qx-circle")).not.toBeNull();
      expect(text(ev.querySelector(".qx-tlb-time"))).toBe("09:30");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline hours#Early and late tasks]]
    it("shows 06:30 at 07:00 and 23:45 at 23:00, with their own times", async () => {
      const h = await setup({ files: { Home: "- [ ] early 📅 2026-12-15 ⏰ 06:30\n- [ ] late 📅 2026-12-15 ⏰ 23:45" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(tlEvents(h, "2026-12-15", 7)).toEqual(["early"]);
      expect(tlEvents(h, "2026-12-15", 23)).toEqual(["late"]);
      expect(text(tlCell(h, "2026-12-15", 7).querySelector(".qx-tlb-time"))).toBe("06:30");
      expect(text(tlCell(h, "2026-12-15", 23).querySelector(".qx-tlb-time"))).toBe("23:45");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline hours#Several events in one hour]]
    it("stacks the events of an hour earliest first, in one grid row per hour for all columns", async () => {
      const h = await setup({ files: { Home: "- [ ] x 📅 2026-12-19 ⏰ 09:40\n- [ ] y 📅 2026-12-19 ⏰ 09:10\n- [ ] z 📅 2026-12-15 ⏰ 09:00" }, settings: WEEK_BOARD, now: "2026-12-14T08:00" });
      expect(tlEvents(h, "2026-12-19", 9)).toEqual(["y", "x"]);
      // One grid: the cells of an hour share a row, so every column's 10:00 row starts at the same height
      const grid = h.$(".qx-tlb-grid")!;
      expect(tlCell(h, "2026-12-15", 10).parentElement).toBe(grid);
      expect(tlCell(h, "2026-12-19", 10).parentElement).toBe(grid);
      const cells = [...grid.children];
      const label10 = cells.findIndex((c) => c.classList.contains("qx-tlb-label") && text(c) === "10:00");
      expect(cells.slice(label10 + 1, label10 + 8).map((c) => (c as HTMLElement).dataset.date)).toEqual(tlDates(h));
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline hours#Long title]]
    it("gives an event the full title as tooltip", async () => {
      const title = "A very long title that does not fit into one narrow column of the week";
      const h = await setup({ files: { Home: `- [ ] ${title} 📅 2026-12-15 ⏰ 09:00` }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(tlItem(h, title).getAttribute("aria-label")).toBe(title);
    });
  });

  describe("current time in the timeline", () => {
    // @tg: verifies:: [[openspec:planning-boards#Current time in the timeline#Line in today's column]]
    it("draws a line halfway down today's 14:00 row at 14:30, scrolls it into view and moves it every minute", async () => {
      const scrolled: Element[] = [];
      const orig = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (this: Element) {
        scrolled.push(this);
      };
      try {
        const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T14:30" });
        const lines = h.$$(".qx-tlb-nowline");
        expect(lines).toHaveLength(1);
        expect(lines[0].parentElement).toBe(tlCell(h, "2026-12-19", 14));
        expect(lines[0].style.top).toBe("50%");
        expect(scrolled).toContain(tlCell(h, "2026-12-19", 14));
        await h.advance(60_000 * 15);
        expect(h.$(".qx-tlb-nowline")!.style.top).toBe("75%");
      } finally {
        Element.prototype.scrollIntoView = orig;
      }
    });

    // @tg: verifies:: [[openspec:planning-boards#Current time in the timeline#Today not shown]]
    it("marks no column and draws no line in next week", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T14:30" });
      await h.click(navBtn(h, "›"));
      expect(h.$(".qx-tlb-head.is-today")).toBeNull();
      expect(h.$(".qx-tlb-nowline")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Current time in the timeline#Today's column scrolled into view]]
    it("scrolls Sunday's column into view when My week is opened in the board layout", async () => {
      const scrolled: { el: Element; opts: unknown }[] = [];
      const orig = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (this: Element, opts?: unknown) {
        scrolled.push({ el: this, opts });
      };
      try {
        const h = await setup({ files: { Home: "" }, settings: { weekLayout: "board" }, now: "2026-12-20T05:00" });
        await h.click(h.railItem("My week"));
        // 05:00 is before the first hour: the heading of today's column
        const hit = scrolled.find((s) => s.el === tlHead(h, "2026-12-20"));
        expect(hit?.opts).toMatchObject({ inline: "center" });
      } finally {
        Element.prototype.scrollIntoView = orig;
      }
    });
  });

  describe("timeline clicks", () => {
    // @tg: verifies:: [[openspec:planning-boards#Timeline clicks#Click an empty hour]]
    it("opens New task with the day and hour of an empty hour", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      await h.click(tlCell(h, "2026-12-17", 15));
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-17");
      expect(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=time]")!.value).toBe("15:00");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline clicks#Click the all-day strip]]
    it("opens New task with the day and no time from the empty strip", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      await h.click(tlStrip(h, "2026-12-17"));
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-17");
      expect(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=time]")?.value ?? "").toBe("");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline clicks#Open and complete]]
    it("opens an event in the drawer and completes and reopens a chip from its circle", async () => {
      const h = await setup({ files: { Home: "- [ ] ev 📅 2026-12-05 ⏰ 09:00\n- [ ] chip 📅 2026-12-05" }, settings: { ...DAY_BOARD, hideDoneByView: { tasks: true, plan: false, month: false } } });
      await h.click(tlItem(h, "ev").querySelector(".qx-tlb-title")!);
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("ev");
      expect(h.modals).toHaveLength(0);
      h.ctx.closeDetail();
      await h.advance(0);
      await h.click(tlItem(h, "chip").querySelector(".qx-circle")!);
      expect(h.lines("Home")[1]).toBe("- [x] chip 📅 2026-12-05 ✅ 2026-12-05");
      await h.click(tlItem(h, "chip").querySelector(".qx-circle")!);
      expect(h.lines("Home")[1]).toBe("- [ ] chip 📅 2026-12-05");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline clicks]]
    it("steps through the tasks day by day with ↓, the strip before the hours", async () => {
      const h = await setup({
        files: { Home: "- [ ] d1 late 📅 2026-12-05 ⏰ 20:00\n- [ ] d1 early 📅 2026-12-05 ⏰ 08:00\n- [ ] d1 chip 📅 2026-12-05\n- [ ] d2 chip 📅 2026-12-06\n- [ ] d2 event 📅 2026-12-06 ⏰ 07:30" },
        settings: DAY_BOARD,
      });
      const order: string[] = [];
      for (let i = 0; i < 5; i++) {
        await h.press("ArrowDown", {}, h.root);
        order.push(h.store.find(h.ctx.selectedId!)!.task.title);
      }
      expect(order).toEqual(["d1 chip", "d1 early", "d1 late", "d2 chip", "d2 event"]);
    });
  });

  describe("task menu in the timeline", () => {
    // @tg: verifies:: [[openspec:planning-boards#Task menu in the timeline#Task menu]]
    it("opens the task menu with Move to shelf on right-click and from the ⋯ button", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-17" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      await h.contextmenu(tlItem(h, "a"));
      expect(h.menu.titles()).toContain("Move to shelf");
      h.menu.hide();
      const more = tlItem(h, "a").querySelector<HTMLElement>(".qx-tlb-more")!;
      expect(more.getAttribute("aria-label")).toBe("More options");
      await h.click(more);
      expect(h.menu.titles()).toContain("Move to shelf");
    });

    // @tg: verifies:: [[openspec:planning-boards#Task menu in the timeline]]
    it("opens the task menu on a long-press on a touch device", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 ⏰ 09:00" }, settings: DAY_BOARD, coarse: true });
      await h.touch(tlItem(h, "a"), { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(h.menu.titles()).toContain("Move to shelf");
    });
  });

  describe("timeline drops", () => {
    const DENTIST = "- [ ] Dentist 📅 2026-12-15 ⏰ 10:20";
    const week = (files: string, extra = {}) => setup({ files: { Home: files }, settings: { ...WEEK_BOARD, autoPostpone: false, ...extra }, now: "2026-12-14T08:00" });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Move to another day and hour]]
    it("moves a task to another day and hour, with a notice", async () => {
      const h = await week(DENTIST);
      await h.drag(tlItem(h, "Dentist"), tlCell(h, "2026-12-17", 14));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Dentist 📅 2026-12-17 ⏰ 14:00/);
      expect(h.notices.at(-1)).toBe("Rescheduled to Thu, 14:00");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Same hour on another day keeps the minutes]]
    it("keeps the minutes when dropped in the same hour of another day", async () => {
      const h = await week(DENTIST);
      await h.drag(tlItem(h, "Dentist"), tlCell(h, "2026-12-17", 10));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Dentist 📅 2026-12-17 ⏰ 10:20/);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Give an untimed task a time]]
    it("gives an untimed chip the hour it is dropped on", async () => {
      const h = await week("- [ ] Taxes 📅 2026-12-18");
      await h.drag(tlItem(h, "Taxes"), tlCell(h, "2026-12-18", 16));
      expect(h.lines("Home")).toEqual(["- [ ] Taxes 📅 2026-12-18 ⏰ 16:00"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Drop on the all-day strip removes the time]]
    it("removes the time when dropped on a day's strip", async () => {
      const h = await week(DENTIST);
      await h.drag(tlItem(h, "Dentist"), tlStrip(h, "2026-12-16"));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Dentist 📅 2026-12-16( \[postponed::1\])?$/);
      expect(h.notices.at(-1)).toBe("Rescheduled to In 2 days");
      // A chip of the strip takes drops for its day as well
      await h.drag(tlItem(h, "Dentist"), tlChipBox(h, "2026-12-17"));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Dentist 📅 2026-12-17/);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Later day counts as postponed]]
    it("counts a drop on a later day as postponed", async () => {
      const h = await week("- [ ] a 📅 2026-12-15");
      await h.drag(tlItem(h, "a"), tlStrip(h, "2026-12-17"));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-17 [postponed::2]"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#One undo step]]
    it("undoes a drop in one step", async () => {
      const h = await week("- [ ] Trip 🛫 2026-12-14 📅 2026-12-15 ⏰ 10:20");
      await h.drag(tlItem(h, "Trip", tlCell(h, "2026-12-15", 10)), tlCell(h, "2026-12-17", 13));
      expect(h.lines("Home")).toEqual(["- [ ] Trip 🛫 2026-12-16 📅 2026-12-17 ⏰ 13:00 [postponed::2]"]);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] Trip 🛫 2026-12-14 📅 2026-12-15 ⏰ 10:20"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops#No reordering in the strip]]
    it("does not reorder or write anything when a chip is dropped on its own day's strip", async () => {
      const h = await setup({ files: { Home: "- [ ] A 📅 2026-12-05\n- [ ] B 📅 2026-12-05" }, settings: { ...DAY_BOARD, sortMode: "manual" } });
      const before = h.vault.writes;
      await h.drag(tlItem(h, "A"), tlStrip(h, "2026-12-05"));
      expect(tlChips(h, "2026-12-05")).toEqual(["A", "B"]);
      expect(h.lines("Home")).toEqual(["- [ ] A 📅 2026-12-05", "- [ ] B 📅 2026-12-05"]);
      expect(h.vault.writes).toBe(before);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline drops]]
    it("makes nothing draggable on a touch device", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 ⏰ 09:00\n- [ ] b 📅 2026-12-05" }, settings: DAY_BOARD, coarse: true });
      expect(tlItem(h, "a").draggable).toBe(false);
      expect(tlItem(h, "b").draggable).toBe(false);
    });
  });

  describe("dropping a multi-day task in the timeline", () => {
    // @tg: verifies:: [[openspec:planning-boards#Dropping a multi-day task in the timeline#Multi-day task moves as a whole]]
    it("moves a bar dragged from Tuesday to Thursday by two days", async () => {
      const h = await setup({ files: { Home: "- [ ] Trip 🛫 2026-12-14 📅 2026-12-16" }, settings: { ...WEEK_BOARD, autoPostpone: false }, now: "2026-12-14T08:00" });
      const bar = tlBar(h, "Trip")!;
      bar.querySelector(".qx-tlb-bar-day[data-date='2026-12-15']")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      await h.drag(bar, tlStrip(h, "2026-12-17"));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Trip 🛫 2026-12-16 📅 2026-12-18/);
    });

    // @tg: verifies:: [[openspec:planning-boards#Dropping a multi-day task in the timeline#Drop on its own bar]]
    it("lets the pointer through the bars to the strip's days while a task is dragged", async () => {
      const h = await setup({ files: { Home: "- [ ] Trip 🛫 2026-12-14 📅 2026-12-16" }, settings: { ...WEEK_BOARD, autoPostpone: false }, now: "2026-12-14T08:00", width: 1300 });
      const bar = tlBar(h, "Trip")!;
      expect(css(bar).pointerEvents).not.toBe("none");
      bar.querySelector(".qx-tlb-bar-day[data-date='2026-12-14']")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      const drag = await h.dragAcross(bar, tlStrip(h, "2026-12-15"));
      await vi.advanceTimersByTimeAsync(1);
      await settle();
      expect(css(bar).pointerEvents).toBe("none");
      expect(tlStrip(h, "2026-12-15").classList).toContain("is-drag-over");
      await drag.drop();
      await vi.advanceTimersByTimeAsync(1);
      await settle();
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Trip 🛫 2026-12-15 📅 2026-12-17/);
      expect(css(tlBar(h, "Trip")!).pointerEvents).not.toBe("none");
    });

    // @tg: verifies:: [[openspec:planning-boards#Dropping a multi-day task in the timeline#Timed multi-day task]]
    it("moves a timed multi-day task by the days between the columns and sets the hour", async () => {
      const h = await setup({ files: { Home: "- [ ] Course 🛫 2026-12-14 📅 2026-12-16 ⏰ 09:00" }, settings: { ...WEEK_BOARD, autoPostpone: false }, now: "2026-12-14T08:00" });
      await h.drag(tlItem(h, "Course", tlCell(h, "2026-12-14", 9)), tlCell(h, "2026-12-15", 13));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Course 🛫 2026-12-15 📅 2026-12-17 ⏰ 13:00/);
    });

    // @tg: verifies:: [[openspec:planning-boards#Dropping a multi-day task in the timeline#Overdue multi-day task]]
    it("gives an overdue multi-day task dragged from today the drop day and moves its start along", async () => {
      const h = await setup({ files: { Home: "- [ ] Draft 🛫 2026-12-14 📅 2026-12-15" }, settings: { ...WEEK_BOARD, autoPostpone: false }, now: "2026-12-19T08:00" });
      expect(tlChips(h, "2026-12-19")).toEqual(["Draft"]);
      await h.drag(tlItem(h, "Draft", tlChipBox(h, "2026-12-19")), tlStrip(h, "2026-12-20"));
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Draft 🛫 2026-12-19 📅 2026-12-20/);
    });
  });

  describe("shelf in the board layout", () => {
    // @tg: verifies:: [[openspec:planning-boards#Shelf in the board layout#Shelved task stays out of the columns]]
    it("keeps a shelved task out of the columns and shows it in Shelved tasks below the timeline", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18 ⏰ 09:00\n- [ ] b 📅 2026-12-18 ⏰ 10:00 [shelved::yes]" }, settings: WEEK_BOARD, now: "2026-12-19T10:00" });
      expect(tlEvents(h, "2026-12-18", 9)).toEqual(["a"]);
      expect(tlEvents(h, "2026-12-18", 10)).toEqual([]);
      const shelf = h.$(".qx-tlb .qx-tlb-below .qx-shelf-card")!;
      expect(h.titles(shelf)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelf in the board layout#Drop from the shelf]]
    it("takes a task dropped from the shelf on an hour off the shelf", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-18 [shelved::yes]" }, settings: { ...WEEK_BOARD, autoPostpone: false }, now: "2026-12-14T10:00" });
      await h.drag(h.row("b"), tlCell(h, "2026-12-16", 11));
      expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-16 ⏰ 11:00"]);
      expect(h.$(".qx-shelf-card")).toBeNull();
      expect(tlEvents(h, "2026-12-16", 11)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelf in the board layout#Shelve from a chip]]
    it("moves a chip to Shelved tasks with Move to shelf, keeping its date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: DAY_BOARD });
      await h.contextmenu(tlItem(h, "a"));
      await h.chooseMenu("Move to shelf");
      expect(tlChips(h, "2026-12-05")).toEqual([]);
      expect(h.titles(h.$(".qx-shelf-card")!)).toEqual(["a"]);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [shelved::yes]"]);
    });
  });

  describe("timeline in narrow panes", () => {
    // @tg: verifies:: [[openspec:planning-boards#Timeline in narrow panes#Tap on a phone]]
    it("opens New task with day and hour when an empty hour is tapped on a touch device", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, now: "2026-12-19T10:00", coarse: true });
      await h.click(tlCell(h, "2026-12-17", 15));
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-17");
      expect(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=time]")!.value).toBe("15:00");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline in narrow panes]]
    it("sizes the columns at least 120 pixels wide and scrolls the board sideways", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, width: 400 });
      expect(h.board.classList).toContain("qx-timeline-board");
      expect(h.$(".qx-tlb")!.style.getPropertyValue("--qx-tlb-days")).toBe("7");
      expect(h.$(".qx-tlb-grid")!.style.gridTemplateColumns).toContain("repeat(7, minmax(var(--qx-tlb-col-min), 1fr))");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline in narrow panes#Seven days on a phone]]
    it("gives each day of a 400 pixel wide view at least 120 pixels and keeps the hour labels at the left edge", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, width: 400 });
      expect(tlDates(h)).toHaveLength(7);
      const w = timelineWidths(h);
      expect(w.column).toBeGreaterThanOrEqual(120);
      expect(w.labels + 7 * w.column + 2 * w.padding).toBeGreaterThan(400);
      expect(css(h.board).overflow).toBe("auto");
      for (const label of h.$$(".qx-tlb-label")) expect([css(label).position, css(label).left]).toEqual(["sticky", "0px"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline in narrow panes#Headings stay on top]]
    it("keeps the day headings at the top edge of the scrolling board", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, width: 1200 });
      expect(css(h.board).overflow).toBe("auto");
      expect(tlHeads(h)).toHaveLength(7);
      for (const head of tlHeads(h)) {
        expect(css(head).position).toBe("sticky");
        expect(css(head).top).toBe("0px");
        // Above the tasks scrolled below it
        expect(Number(css(head).zIndex)).toBeGreaterThan(Number(css(h.$(".qx-tlb-label")!).zIndex));
      }
    });

    // @tg: verifies:: [[openspec:planning-boards#Timeline in narrow panes#Wide pane]]
    it("fits seven equally wide columns into a 1200 pixel wide board", async () => {
      const h = await setup({ files: { Home: "" }, settings: WEEK_BOARD, width: 1200 });
      const w = timelineWidths(h);
      expect(w.labels + 7 * w.column + 2 * w.padding).toBeLessThanOrEqual(1200);
      expect(css(h.$(".qx-tlb")!).width).toMatch(/^max\(100%,/);
      expect(h.$(".qx-tlb-grid")!.style.gridTemplateColumns).toMatch(/ repeat\(7, minmax\([^ ]+, 1fr\)\)$/);
    });
  });
});

describe("planning boards: motivation", () => {
  const MON = "2026-12-21T10:00";
  const line = (card: Element) => card.querySelector(".qx-day-complete");
  const lineText = (card: Element) => text(card.querySelector(".qx-day-complete-text"));
  const check = (card: Element) => card.querySelector(".qx-day-complete-check");
  const circle = (h: Harness, title: string) => h.$(".qx-circle", h.row(title))!;
  const today = (h: Harness) => h.$(".qx-day-card.is-today")!;

  describe("day complete", () => {
    // @tg: verifies:: [[openspec:planning-boards#Day complete#Last task of the day]]
    it("shows the line when the last open task of today is completed, drawing the check mark once", async () => {
      const h = await setup({
        files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21" },
        now: MON,
        motion: true,
        settings: { checkingAnimation: "off" },
      });
      expect(line(today(h))).toBeNull();
      await h.click(circle(h, "b"));
      expect(lineText(today(h))).toBe("Day complete · 2 done");
      expect(check(today(h))!.classList).toContain("is-drawing");
      expect(text(h.$(".qx-day-progress-text"))).toBe("2/2 (100%)");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Open task left]]
    it("is not shown while an open task of today is left", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21" }, now: MON });
      expect(line(today(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Overdue task keeps the day open]]
    it("is not shown while an overdue task is open", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-18" }, now: MON, settings: { autoPostpone: false } });
      expect(line(today(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Nothing completed]]
    it("is not shown on a day without tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-22" }, now: MON, settings: { batchClickSelectsOnly: "off" } });
      expect(line(today(h))).toBeNull();
      await h.click(h.button(/^(Batch|Exit batch)$/));
      expect(text(today(h).querySelector(".qx-day-card-body .qx-empty"))).toBe("No tasks");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Only failed tasks]]
    it("is not shown when the only task of today failed", async () => {
      const h = await setup({ files: { Home: "- [-] a 📅 2026-12-21 ❌ 2026-12-21" }, now: MON });
      expect(line(today(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Failed task does not keep the day open]]
    it("does not let a failed task keep the day open", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [-] b 📅 2026-12-21 ❌ 2026-12-21" }, now: MON });
      expect(lineText(today(h))).toBe("Day complete · 1 done");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Running multi-day task]]
    it("does not let a running multi-day task keep the day open, and shows the line above its row", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 🛫 2026-12-20 📅 2026-12-22" }, now: MON });
      const card = today(h);
      expect(lineText(card)).toBe("Day complete · 1 done");
      const body = card.querySelector(".qx-day-card-body")!;
      expect(body.firstElementChild).toBe(line(card));
      expect(line(card)!.compareDocumentPosition(h.row("b", card)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Multi-day task on its last day keeps the day open]]
    it("lets a multi-day task keep the day open on its last day", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-22 ✅ 2026-12-22\n- [ ] b 🛫 2026-12-20 📅 2026-12-22" }, now: "2026-12-22T10:00" });
      expect(line(today(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Repeating task]]
    it("completes the day with a repeating task, whose next occurrence goes to tomorrow", async () => {
      const h = await setup({ files: { Home: "- [ ] Review 📅 2026-12-21 🔁 every day" }, now: MON });
      await h.click(circle(h, "Review"));
      expect(lineText(today(h))).toBe("Day complete · 1 done");
      expect(bodyTitles(cardFor(h, "Tomorrow"))).toContain("Review");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Shelved task]]
    it("leaves shelved tasks out", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21 [shelved::yes]" }, now: MON });
      expect(lineText(today(h))).toBe("Day complete · 1 done");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Subtasks do not count]]
    it("counts a completed task with completed subtasks once", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n  - [x] s1 ✅ 2026-12-21\n  - [x] s2 ✅ 2026-12-21" }, now: MON });
      expect(lineText(today(h))).toBe("Day complete · 1 done");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Filters do not complete the day]]
    it("is not shown when a filter hides the open task, while the bar is full", async () => {
      const h = await setup({ files: { Home: "- [x] a #work 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b #home 📅 2026-12-21" }, now: MON });
      h.ctx.activeTag = "work";
      flushSync();
      await settle();
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/1 (100%)");
      expect(line(today(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Chosen context does not complete the day]]
    it("is not shown when the chosen context hides the open task", async () => {
      const h = await setup({ files: { Home: "- [x] a #work 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b #home 📅 2026-12-21" }, now: MON, settings: { contexts: [WORK] } });
      await h.click(h.$('.qx-rail-contexts [data-rail-key="contexts:Work"]')!);
      expect(h.queryRow("b")).toBeNull();
      expect(line(today(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Hide completed]]
    it("shows the line in place of the empty card while completed tasks are hidden", async () => {
      const h = await setup({
        files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [x] b 📅 2026-12-21 ✅ 2026-12-21\n- [x] c 📅 2026-12-21 ✅ 2026-12-21" },
        now: MON,
        settings: { hideDoneByView: { tasks: true, plan: true, month: false }, batchClickSelectsOnly: "off" },
      });
      expect(bodyTitles(today(h))).toEqual([]);
      expect(lineText(today(h))).toBe("Day complete · 3 done");
      await h.click(h.button(/^(Batch|Exit batch)$/));
      expect(today(h).querySelector(".qx-day-card-body .qx-empty")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#New task after the day is complete]]
    it("hides the line for a new open task and shows it again without drawing once that is done", async () => {
      const h = await setup({
        files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21" },
        now: MON,
        motion: true,
        settings: { checkingAnimation: "off" },
      });
      await h.click(circle(h, "b"));
      expect(lineText(today(h))).toBe("Day complete · 2 done");
      await h.store.addTask("Home", "c", undefined, { due: "2026-12-21" });
      await settle();
      expect(line(today(h))).toBeNull();
      await h.click(circle(h, "c"));
      expect(lineText(today(h))).toBe("Day complete · 3 done");
      expect(check(today(h))!.classList).not.toContain("is-drawing");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Opening the view on a complete day]]
    it("shows the check mark without drawing when the view opens on a complete day", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21" }, now: MON, motion: true });
      expect(lineText(today(h))).toBe("Day complete · 1 done");
      expect(check(today(h))).not.toBeNull();
      expect(check(today(h))!.classList).not.toContain("is-drawing");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Reduced motion]]
    it("shows the check mark without drawing when the system asks for reduced motion", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21" }, now: MON });
      await h.click(circle(h, "b"));
      expect(lineText(today(h))).toBe("Day complete · 2 done");
      expect(check(today(h))!.classList).not.toContain("is-drawing");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Only today's card]]
    it("is shown on today's card only", async () => {
      const h = await setup({ files: { Home: "- [x] t 📅 2026-12-22 ✅ 2026-12-21" }, now: MON });
      expect(cards(h)).toHaveLength(3);
      expect(line(cardFor(h, "Tomorrow"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Today as the second card]]
    it("follows today's card when it is the second card", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21" }, now: MON });
      await h.click(navBtn(h, "‹"));
      expect(cards(h).map((c) => !!line(c))).toEqual([false, true, false]);
      expect(cards(h)[1].classList).toContain("is-today");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Next day]]
    it("moves to the new today's card when the date changes", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [x] b 📅 2026-12-21 ✅ 2026-12-21\n- [ ] c 📅 2026-12-22" }, now: "2026-12-21T23:59" });
      expect(lineText(today(h))).toBe("Day complete · 2 done");
      await h.advance(61_000);
      expect(text(today(h).querySelector(".qx-day-card-title"))).toContain("Dec 22");
      expect(h.$$(".qx-day-complete")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Phone]]
    it("is shown on a phone as on the desktop, without changing the header", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21" }, now: MON, width: 400 });
      expect(lineText(today(h))).toBe("Day complete · 1 done");
      expect(h.header.querySelector(".qx-day-complete")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Chinese interface]]
    it("reads 今日已完成 · 共 7 项 in Chinese", async () => {
      const files = { Home: Array.from({ length: 7 }, (_, i) => `- [x] t${i} 📅 2026-12-21 ✅ 2026-12-21`).join("\n") };
      const h = await setup({ files, now: MON, lang: "zh" });
      expect(text(h.$(".qx-day-complete-text"))).toBe("今日已完成 · 共 7 项");
    });

    // @tg: verifies:: [[openspec:planning-boards#Day complete#Turned off in an earlier version]]
    it("is shown although an earlier version saved it as turned off", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21" }, now: MON, settings: { showDayComplete: false } as never });
      expect(text(line(today(h)))).toBe("Day complete · 1 done");
    });
  });

  describe("days off", () => {
    const OFF = { dayOffTag: "off" };

    // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Past day-off task is not on today]]
    it("does not show a past open day-off task on today", async () => {
      const h = await setup({ files: { Home: "- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16" }, now: MON, settings: OFF });
      expect(bodyTitles(today(h))).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16"]);
      await h.click(h.railItem("My week"));
      await h.click(navBtn(h, "‹"));
      expect(bodyTitles(cardFor(h, "Dec 15"))).toEqual(["Vacation"]);
      expect(bodyTitles(cardFor(h, "Dec 16"))).toEqual(["Vacation"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Days off#Vacation]]
    it("makes every day of a vacation task a day off, with its row on each card", async () => {
      const h = await setup({ files: { Home: "- [ ] Vacation #off 🛫 2026-12-24 📅 2026-12-31" }, now: MON, settings: { ...OFF, daySpan: 7 } });
      const off = h.store.dayOffDates();
      expect([...off].sort()).toEqual(["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"]);
      h.ctx.planOffset.day = 7;
      flushSync();
      for (const d of ["Dec 28", "Dec 29", "Dec 30", "Dec 31"]) expect(bodyTitles(cardFor(h, d))).toEqual(["Vacation"]);
      expect(bodyTitles(cardFor(h, "Jan 1"))).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Days off#Single day off]]
    it("makes the day of a single dated day-off task a day off", async () => {
      const h = await setup({ files: { Home: "- [ ] Sick #off 📅 2026-12-16" }, now: MON, settings: OFF });
      expect([...h.store.dayOffDates()]).toEqual(["2026-12-16"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Days off#Not counted in the card]]
    it("leaves a day-off task out of the open number, the bar and Day complete", async () => {
      const h = await setup({ files: { Home: "- [ ] Holiday #off 📅 2026-12-21\n- [x] a 📅 2026-12-21 ✅ 2026-12-21" }, now: MON, settings: OFF });
      const card = today(h);
      expect(text(card.querySelector(".qx-day-card-head .qx-col-count"))).toBe("0");
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/1 (100%)");
      expect(lineText(card)).toBe("Day complete · 1 done");
      expect(line(card)!.compareDocumentPosition(h.row("Holiday", card)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:planning-boards#Days off#Not counted on the other boards]]
    it("leaves a day-off task out of the open number in My week and My month", async () => {
      const h = await setup({ files: { Home: "- [ ] Holiday #off 📅 2026-12-21\n- [ ] a 📅 2026-12-21" }, now: MON, settings: { ...OFF, defaultSection: "week" } });
      expect(text(h.$(".qx-day-card[data-date='2026-12-21'] .qx-col-count"))).toBe("1");
      await h.click(h.railItem("My month"));
      expect(text(h.$(".qx-month-day-card[data-date='2026-12-21'] .qx-col-count"))).toBe("1 open");
      expect(h.$(".qx-hm-cell.is-selected")!.getAttribute("aria-label")).toContain("1");
    });

    it.each([
      // @tg: verifies:: [[openspec:planning-boards#Days off#Failed day-off task]]
      ["a failed task", "- [-] Vacation #off 📅 2026-12-16 ❌ 2026-12-10"],
      // @tg: verifies:: [[openspec:planning-boards#Days off#Subtask with the tag]]
      ["a subtask", "- [ ] Plan 📅 2026-12-16\n  - [ ] rest #off"],
      // @tg: verifies:: [[openspec:planning-boards#Days off#Sub-tag does not match]]
      ["a sub-tag", "- [ ] a #off/later 📅 2026-12-16"],
      // @tg: verifies:: [[openspec:planning-boards#Days off#Undated task with the tag]]
      ["an undated task", "- [ ] Someday #off"],
    ])("makes no day off for %s", async (_, md) => {
      const h = await setup({ files: { Home: md }, now: MON, settings: OFF });
      expect([...h.store.dayOffDates()]).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Days off#No tag set]]
    it("has no days off without a tag, and the task counts like any other", async () => {
      const h = await setup({ files: { Home: "- [ ] Vacation #off 📅 2026-12-21" }, now: MON });
      expect([...h.store.dayOffDates()]).toEqual([]);
      expect(text(today(h).querySelector(".qx-day-card-head .qx-col-count"))).toBe("1");
      expect(text(h.$(".qx-day-progress-text"))).toBe("0/1 (0%)");
    });
  });

  describe("streak at risk", () => {
    const THU_EVENING = "2026-12-17T19:00";
    const risk = (h: Harness) => text(today(h).querySelector(".qx-day-streak-risk"));
    const completed = (...days: number[]) => days.map((d, i) => `- [x] t${i} ✅ 2026-12-${String(d).padStart(2, "0")}`).join("\n");

    // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Evening without a completion]]
    it("shows the line in the evening of a 3-day streak without a completion today", async () => {
      const h = await setup({ files: { Home: completed(14, 15, 16) }, now: THU_EVENING });
      expect(risk(h)).toBe("3-day streak · complete a task today to keep it");
      expect(today(h).querySelector(".qx-day-card-body")!.firstElementChild!.classList).toContain("qx-day-streak-risk");
      expect(h.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Before the evening]]
    it("shows the line within a minute of 18:00", async () => {
      const h = await setup({ files: { Home: completed(14, 15, 16) }, now: "2026-12-17T17:30" });
      expect(risk(h)).toBe("");
      await h.advance(29 * 60_000);
      expect(risk(h)).toBe("");
      await h.advance(61_000);
      expect(risk(h)).toBe("3-day streak · complete a task today to keep it");
    });

    // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Completing a task]]
    it("goes when a task is completed", async () => {
      const h = await setup({ files: { Home: `${completed(14, 15, 16)}\n- [ ] a 📅 2026-12-17` }, now: THU_EVENING });
      expect(risk(h)).not.toBe("");
      await h.click(circle(h, "a"));
      expect(risk(h)).toBe("");
    });

    it.each([
      // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Short streak]]
      ["a short streak", completed(15, 16), THU_EVENING, {}],
      // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Rest day]]
      ["a rest day", completed(16, 17, 18), "2026-12-19T19:00", { restDays: [6, 0] }],
      // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Day off]]
      ["a day off", `${completed(14, 15, 16)}\n- [ ] Sick #off 📅 2026-12-17`, THU_EVENING, { dayOffTag: "off" }],
      // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Missed day still available]]
      ["a missed day still available", completed(14, 15, 16), THU_EVENING, { allowMissedDay: true }],
      // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Reminder off]]
      ["the reminder off", completed(14, 15, 16), THU_EVENING, { streakReminder: false }],
    ])("is not shown with %s", async (_, md, now, settings) => {
      const h = await setup({ files: { Home: md }, now, settings });
      expect(today(h).querySelector(".qx-day-streak-risk")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Missed day already used]]
    it("is shown when this week's missed day is already used", async () => {
      const h = await setup({ files: { Home: completed(11, 12, 13, 14, 16) }, now: THU_EVENING, settings: { allowMissedDay: true } });
      expect(risk(h)).toBe("5-day streak · complete a task today to keep it");
    });

    // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Chosen context]]
    it("counts all tasks, whatever context is chosen", async () => {
      const md = [14, 15, 16].map((d) => `- [x] h${d} #home ✅ 2026-12-${d}`).join("\n");
      const h = await setup({ files: { Home: md }, now: THU_EVENING, settings: { contexts: [WORK], activeContext: "Work" } });
      expect(risk(h)).toBe("3-day streak · complete a task today to keep it");
    });

    // @tg: verifies:: [[openspec:planning-boards#Streak at risk#Chinese interface]]
    it("reads 已连续 3 天 · 今天完成一项即可延续 in Chinese", async () => {
      const h = await setup({ files: { Home: completed(14, 15, 16) }, now: THU_EVENING, lang: "zh" });
      expect(text(h.$(".qx-day-streak-risk"))).toBe("已连续 3 天 · 今天完成一项即可延续");
    });
  });

  describe("daily goal ring", () => {
    const ring = (h: Harness, card: Element = today(h)) => card.querySelector<HTMLElement>(".qx-day-card-head .qx-goal-ring");
    const share = (h: Harness) => ring(h)!.querySelector(".qx-goal-ring-fill")!.getAttribute("stroke-dasharray");
    const doneToday = (n: number, prefix = "t") => Array.from({ length: n }, (_, i) => `- [x] ${prefix}${i} ✅ 2026-12-21`).join("\n");

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Below the goal]]
    it("fills the ring by the share of the goal", async () => {
      const h = await setup({ files: { Home: doneToday(3) }, now: MON, settings: { dailyGoal: 5 } });
      expect(share(h)).toBe("60 100");
      expect(ring(h)!.getAttribute("aria-label")).toBe("Daily goal: 3 of 5 done");
      expect(ring(h)!.classList).not.toContain("is-reached");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Goal reached]]
    it("closes the ring with a check mark when the goal is reached", async () => {
      const h = await setup({ files: { Home: `${doneToday(4)}\n- [ ] a 📅 2026-12-21` }, now: MON, settings: { dailyGoal: 5 } });
      await h.click(circle(h, "a"));
      expect(ring(h)!.classList).toContain("is-reached");
      expect(ring(h)!.querySelector(".qx-goal-ring-check")).not.toBeNull();
      expect(ring(h)!.getAttribute("aria-label")).toBe("Daily goal reached");
      expect(h.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Beyond the goal]]
    it("looks the same beyond the goal", async () => {
      const h = await setup({ files: { Home: doneToday(8) }, now: MON, settings: { dailyGoal: 5 } });
      expect(share(h)).toBe("100 100");
      expect(ring(h)!.getAttribute("aria-label")).toBe("Daily goal reached");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Nothing completed yet]]
    it("is empty while nothing was completed today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21" }, now: MON, settings: { dailyGoal: 3 } });
      expect(share(h)).toBe("0 100");
      expect(ring(h)!.getAttribute("aria-label")).toBe("Daily goal: 0 of 3 done");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Task of another day completed today]]
    it("counts a task of another day completed today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-23" }, now: MON, settings: { dailyGoal: 1 } });
      await h.click(navBtn(h, "›"));
      await h.click(navBtn(h, "›"));
      await h.click(circle(h, "a"));
      await h.click(navBtn(h, "Today"));
      expect(ring(h)!.classList).toContain("is-reached");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Reopening a task]]
    it("follows a reopened task", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [x] b 📅 2026-12-21 ✅ 2026-12-21" }, now: MON, settings: { dailyGoal: 2, hideDoneByView: { tasks: true, plan: false, month: false } } });
      expect(ring(h)!.classList).toContain("is-reached");
      await h.click(circle(h, "a"));
      expect(share(h)).toBe("50 100");
      expect(ring(h)!.getAttribute("aria-label")).toBe("Daily goal: 1 of 2 done");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Subtasks do not count]]
    it("counts top-level tasks only", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-21\n  - [x] s1 ✅ 2026-12-21\n  - [x] s2 ✅ 2026-12-21" }, now: MON, settings: { dailyGoal: 3 } });
      expect(ring(h)!.getAttribute("aria-label")).toBe("Daily goal: 1 of 3 done");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Filters do not change the ring]]
    it("does not follow the filters or the chosen context", async () => {
      const md = "- [x] a #work ✅ 2026-12-21\n- [x] b #home ✅ 2026-12-21\n- [x] c #home ✅ 2026-12-21";
      const h = await setup({ files: { Home: md }, now: MON, settings: { dailyGoal: 3, contexts: [WORK] } });
      h.ctx.activeTag = "work";
      flushSync();
      await settle();
      expect(ring(h)!.classList).toContain("is-reached");
      h.ctx.activeTag = null;
      await h.click(h.$('.qx-rail-contexts [data-rail-key="contexts:Work"]')!);
      expect(ring(h)!.classList).toContain("is-reached");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Only today's card]]
    it("is shown on today's card only", async () => {
      const h = await setup({ files: { Home: "" }, now: MON, settings: { dailyGoal: 3 } });
      expect(cards(h).map((c) => !!ring(h, c))).toEqual([true, false, false]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Phone]]
    it("is shown in the card header on a phone, and not in the phone header", async () => {
      const h = await setup({ files: { Home: "" }, now: MON, width: 400, settings: { dailyGoal: 3 } });
      expect(ring(h)).not.toBeNull();
      expect(h.header.querySelector(".qx-goal-ring")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Chinese interface]]
    it("reads 每日目标：已完成 3/5 项, then 已达成每日目标, in Chinese", async () => {
      const h = await setup({ files: { Home: `${doneToday(3)}\n- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21` }, now: MON, lang: "zh", settings: { dailyGoal: 5 } });
      expect(ring(h)!.getAttribute("aria-label")).toBe("每日目标：已完成 3/5 项");
      await h.click(circle(h, "a"));
      await h.click(circle(h, "b"));
      expect(ring(h)!.getAttribute("aria-label")).toBe("已达成每日目标");
    });

    // @tg: verifies:: [[openspec:planning-boards#Daily goal ring#Goal off]]
    it("is not shown with the goal off", async () => {
      const h = await setup({ files: { Home: doneToday(3) }, now: MON });
      expect(h.$$(".qx-goal-ring")).toHaveLength(0);
    });
  });

  describe("goal days in the heatmap", () => {
    const MONTH = { defaultSection: "month" };
    const done = (n: number, date: string, prefix: string) => Array.from({ length: n }, (_, i) => `- [x] ${prefix}${i} ✅ ${date}`).join("\n");
    const marker = (c: Element) => c.querySelector(".qx-hm-goal-dot");

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Goal day]]
    it("marks a day that reached the goal and extends its tooltip", async () => {
      const h = await setup({ files: { Home: `${done(3, "2026-12-03", "a")}\n${done(2, "2026-12-04", "b")}` }, settings: { ...MONTH, dailyGoal: 3 } });
      expect(hmCell(h, 3).classList).toContain("hm-3");
      expect(marker(hmCell(h, 3))).not.toBeNull();
      expect(hmCell(h, 3).getAttribute("aria-label")).toBe("2026-12-03: 3 done, 0 open · goal reached");
      expect(hmCell(h, 4).classList).toContain("hm-2");
      expect(marker(hmCell(h, 4))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Same marker beyond the goal]]
    it("uses the same marker beyond the goal", async () => {
      const h = await setup({ files: { Home: `${done(3, "2026-12-03", "a")}\n${done(12, "2026-12-05", "b")}` }, settings: { ...MONTH, dailyGoal: 3 } });
      expect(marker(hmCell(h, 3))!.outerHTML).toBe(marker(hmCell(h, 5))!.outerHTML);
    });

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Legend]]
    it("explains the marker in the legend", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...MONTH, dailyGoal: 3 } });
      const legend = text(h.$(".qx-hm-legend"));
      expect(legend).toBe("Less More Goal reached");
      expect(h.$(".qx-hm-legend .qx-hm-goal-dot")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Changing the goal]]
    it("judges days by the goal as it is set now", async () => {
      const h = await setup({ files: { Home: done(3, "2026-12-03", "a") }, settings: { ...MONTH, dailyGoal: 3 } });
      expect(marker(hmCell(h, 3))).not.toBeNull();
      h.settings.dailyGoal = 5;
      h.store.trigger("update");
      await settle();
      expect(marker(hmCell(h, 3))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Chosen context]]
    it("follows the chosen context", async () => {
      const h = await setup({ files: { Home: "- [x] w #work ✅ 2026-12-03\n- [x] x #home ✅ 2026-12-03" }, settings: { ...MONTH, dailyGoal: 2, contexts: [WORK] } });
      expect(marker(hmCell(h, 3))).not.toBeNull();
      await h.click(h.$('.qx-rail-contexts [data-rail-key="contexts:Work"]')!);
      expect(hmCell(h, 3).classList).toContain("hm-1");
      expect(marker(hmCell(h, 3))).toBeNull();
    });

    it("does not count completed day-off tasks toward the goal", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-03\n- [x] Sick #off 📅 2026-12-03 ✅ 2026-12-03" }, settings: { ...MONTH, dailyGoal: 2, dayOffTag: "off" } });
      expect(hmCell(h, 3).classList).toContain("hm-2");
      expect(marker(hmCell(h, 3))).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Chinese interface]]
    it("names the marker 达成目标 in Chinese", async () => {
      const h = await setup({ files: { Home: "" }, lang: "zh", settings: { ...MONTH, dailyGoal: 3 } });
      expect(text(h.$(".qx-hm-leg-goal"))).toBe("达成目标");
    });

    // @tg: verifies:: [[openspec:planning-boards#Goal days in the heatmap#Goal off]]
    it("shows no marker, tooltip suffix or legend entry with the goal off", async () => {
      const h = await setup({ files: { Home: done(3, "2026-12-03", "a") }, settings: MONTH });
      expect(marker(hmCell(h, 3))).toBeNull();
      expect(hmCell(h, 3).getAttribute("aria-label")).toBe("2026-12-03: 3 done, 0 open");
      expect(h.$(".qx-hm-leg-goal")).toBeNull();
    });
  });
});

// ---------- "Fit my day" ----------

const DAY = "2026-12-21";
const fitBtn = (h: Harness) => h.$(".qx-fit-btn")!;
const fitDisabled = (h: Harness) => fitBtn(h).getAttribute("aria-disabled") === "true";
/** The blocks of the preview as `HH:MM–HH:MM title`, in document order */
const blocks = (h: Harness) => h.$$(".qx-tl-block").map((b) => `${text(b.querySelector(".qx-tl-time"))} ${text(b.querySelector(".qx-tl-title"))}`);
const block = (h: Harness, title: string) => h.$$(".qx-tl-block").find((b) => text(b.querySelector(".qx-tl-title")) === title)!;
const notFit = (h: Harness) => h.$$(".qx-fit-notfit-item").map(text);
const rowTitles = (row: Element) => [...row.querySelectorAll(".qx-tl-event:not(.qx-tl-block)")].map((e) => text(e.querySelector(".qx-tl-title")));

/** Open "Schedule" on `now` (default 2026-12-21 08:40) with the list Home */
async function schedule(home: string, opts: { now?: string; settings?: Record<string, unknown>; files?: Record<string, string>; coarse?: boolean } = {}) {
  const h = await setup({ files: { Home: home, ...(opts.files ?? {}) }, now: opts.now ?? `${DAY}T08:40`, settings: opts.settings, coarse: opts.coarse });
  await h.click(h.railItem("Schedule"));
  return h;
}

const FIXED_DAY = [
  "- [ ] Standup 📅 2026-12-21 ⏰ 09:30",
  "- [ ] Report 📅 2026-12-21 [important::yes] [urgent::yes]",
  "- [ ] Review 📅 2026-12-21 [important::yes]",
  "- [ ] Call 📅 2026-12-21 [urgent::yes]",
  "- [ ] Email 📅 2026-12-21",
  "- [ ] Tidy 📅 2026-12-21",
].join("\n");

describe("fit my day", () => {
  describe("fit my day button", () => {
    // @tg: verifies:: [[openspec:planning-boards#Fit my day button#Button on the board]]
    it("shows Fit my day in the head of All day / no time", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21");
      expect(fitBtn(h).closest(".qx-timeline-allday-head")).not.toBeNull();
      expect(text(fitBtn(h))).toBe("Fit my day");
      expect(fitDisabled(h)).toBe(false);
    });

    // @tg: verifies:: [[openspec:planning-boards#Fit my day button#Re-fit on today]]
    it("reads Re-fit from now on today with a proposed time", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]");
      expect(text(fitBtn(h))).toBe("Re-fit from now");
    });

    // @tg: verifies:: [[openspec:planning-boards#Fit my day button#Re-fit on another day]]
    it("reads Re-fit on another day with a proposed time", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-22 ⏰ 10:10 [proposed::yes]");
      expect(text(fitBtn(h))).toBe("Fit my day");
      await h.click(navBtn(h, "›"));
      expect(text(fitBtn(h))).toBe("Re-fit");
    });

    // @tg: verifies:: [[openspec:planning-boards#Fit my day button#Nothing to place]]
    it("is disabled with a tooltip when every open task has a chosen time", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 ⏰ 10:00\n- [x] b 📅 2026-12-21 ✅ 2026-12-21");
      expect(fitDisabled(h)).toBe(true);
      expect(fitBtn(h).getAttribute("aria-label")).toBe("No tasks without a time");
      await h.click(fitBtn(h));
      expect(h.$(".qx-fit-bar")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Fit my day button#Past day]]
    it("is disabled on a day before today", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-20\n- [ ] b 📅 2026-12-21", { settings: { autoPostpone: false } });
      await h.click(navBtn(h, "‹"));
      expect(fitDisabled(h)).toBe(true);
      expect(fitBtn(h).getAttribute("aria-label")).toBe("Days before today cannot be planned");
    });

    // @tg: verifies:: [[openspec:planning-boards#Fit my day button]]
    it("is disabled while a preview is open", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(fitDisabled(h)).toBe(true);
      expect(fitBtn(h).getAttribute("aria-label")).toBe("A proposal is open");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview]]
    it("drops a preview left open over midnight", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-22", { now: `${DAY}T23:50`, settings: { workingHours: "" } });
      await h.click(fitBtn(h));
      expect(h.$(".qx-fit-bar")).not.toBeNull();
      await h.advance(20 * 60 * 1000);
      expect(text(h.$(".qx-timeline-date"))).toContain("2026-12-22");
      expect(h.$(".qx-fit-bar")).toBeNull();
      expect(fitDisabled(h)).toBe(false);
    });
  });

  describe("timetable placement rule", () => {
    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#A day around a fixed task]]
    it("proposes a day around a fixed task in the order of Priority first", async () => {
      const h = await schedule(FIXED_DAY);
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 Report", "10:10–10:40 Review", "10:50–11:20 Call", "11:30–12:00 Email", "14:00–14:30 Tidy"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Manual order decides]]
    it("takes the tasks in the day's manual order", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 [order::2]\n- [ ] b 📅 2026-12-21 [order::1]", { settings: { sortMode: "manual" } });
      expect(h.titles(h.$(".qx-timeline-allday")!)).toEqual(["b", "a"]);
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 b", "09:40–10:10 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Completed timed task is not busy]]
    it("does not count a completed timed task as busy", async () => {
      const h = await schedule("- [x] Standup 📅 2026-12-21 ⏰ 09:30 ✅ 2026-12-21\n- [ ] a 📅 2026-12-21", { now: `${DAY}T09:30` });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:30–10:00 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Tasks left out]]
    it("leaves out shelved tasks and multi-day tasks that end after the day", async () => {
      const h = await schedule("- [ ] s 📅 2026-12-21 [shelved::yes]\n- [ ] m 🛫 2026-12-20 📅 2026-12-23\n- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 a"]);
      expect(h.$(".qx-fit-notfit")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Blocked and waiting tasks left out]]
    it("leaves out blocked and waiting tasks", async () => {
      const h = await schedule("", {
        files: { Work: "- [ ] a 📅 2026-12-21 ^a1\n- [ ] b 📅 2026-12-21 [blockedBy::[[Work#^a1]]]\n- [ ] c 📅 2026-12-21 [waiting::[[Alice]]] [since::2026-12-20]" },
      });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 a"]);
      expect(h.$(".qx-fit-notfit")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule]]
    it("does not count the proposed time of a blocked task as busy", async () => {
      const h = await schedule("", {
        files: { Work: "- [ ] a 📅 2026-12-21 ^a1\n- [ ] b 📅 2026-12-21 ⏰ 09:00 [proposed::yes] [blockedBy::[[Work#^a1]]]" },
      });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Last day of a multi-day task]]
    it("places a multi-day task on its last day", async () => {
      const h = await schedule("- [ ] m 🛫 2026-12-20 📅 2026-12-23", { now: "2026-12-23T08:00" });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 m"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Hidden fixed task stays busy]]
    it("keeps a fixed task busy while a search hides it", async () => {
      const h = await schedule("- [ ] Standup 📅 2026-12-21 ⏰ 09:30\n- [ ] task one 📅 2026-12-21\n- [ ] task two 📅 2026-12-21", { now: `${DAY}T09:20` });
      h.ctx.query = "task";
      await settle();
      expect(h.$$(".qx-tl-event:not(.qx-tl-block)")).toHaveLength(0);
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["10:10–10:40 task one", "10:50–11:20 task two"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Re-fit keeps chosen times]]
    it("plans proposed times again from now around chosen times", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]\n- [ ] b 📅 2026-12-21 ⏰ 15:00\n- [ ] c 📅 2026-12-21", { now: `${DAY}T14:00` });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["14:00–14:30 a", "15:40–16:10 c"]);
      expect(rowTitles(tlRow(h, "15:00"))).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Length from the estimate]]
    it("plans a task with its estimate, then its duration tag, then the default length", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 [estimate::1h30m]\n- [ ] b #15min 📅 2026-12-21\n- [ ] c 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(blocks(h).map((b) => b.replace(/ ?#15min/, ""))).toEqual(["09:00–10:30 a", "10:40–10:55 b", "11:05–11:35 c"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Time already spent]]
    it("plans what remains of an estimate, at least 5 minutes", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 [estimate::2h] [spent::1h15m]\n- [ ] b 📅 2026-12-21 [estimate::1h] [spent::1h30m]");
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:45 a", "09:55–10:00 b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Longer than every working period]]
    it("lists a task longer than every working period under Did not fit", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 [estimate::5h]\n- [ ] b 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 b"]);
      expect(notFit(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Fixed task with an estimate]]
    it("keeps a fixed task busy for its whole estimate, whatever was spent", async () => {
      const h = await schedule("- [ ] Workshop 📅 2026-12-21 ⏰ 09:00 [estimate::2h] [spent::30m]\n- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["11:10–11:40 a"]);
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Change the working hours]]
    it("uses the saved working hours, task length and break", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21", { now: `${DAY}T07:00`, settings: { workingHours: "08:00-16:00", defaultTaskMinutes: 45, breakMinutes: 0 } });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["08:00–08:45 a", "08:45–09:30 b"]);
    });
  });

  describe("timetable preview", () => {
    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Preview after the button]]
    it("shows dashed blocks sorted with the events and a bar with Apply and Discard", async () => {
      const h = await schedule(FIXED_DAY);
      await h.click(fitBtn(h));
      const row = tlRow(h, "09:00");
      expect([...row.querySelectorAll(".qx-tl-event")].map((e) => text(e.querySelector(".qx-tl-time")) + " " + text(e.querySelector(".qx-tl-title")))).toEqual([
        "09:00–09:30 Report",
        "09:30 Standup",
      ]);
      expect(row.querySelector(".qx-tl-block")!.classList).toContain("qx-tl-event");
      expect(text(h.$(".qx-fit-summary"))).toBe("Proposal: 5 tasks");
      expect(h.$(".qx-fit-apply")).not.toBeNull();
      expect(h.$(".qx-fit-discard")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview]]
    it("shows a block in its list's color", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21", { settings: { listColors: { Home: "green" } } });
      await h.click(fitBtn(h));
      expect(block(h, "a").classList).toContain("c-green");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Nothing is written before Apply]]
    it("writes nothing and adds no undo step before Apply", async () => {
      const h = await schedule(FIXED_DAY);
      const before = h.file("Home");
      await h.click(fitBtn(h));
      expect(h.file("Home")).toBe(before);
      expect(h.$(".qx-undo-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Discard]]
    it("closes without a change on Discard", async () => {
      const h = await schedule(FIXED_DAY);
      const before = h.file("Home");
      await h.click(fitBtn(h));
      await h.click(h.$(".qx-fit-discard")!);
      expect(h.$(".qx-fit-bar")).toBeNull();
      expect(blocks(h)).toEqual([]);
      expect(h.file("Home")).toBe(before);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Bar with tasks that did not fit]]
    it("counts the tasks that did not fit in the bar", async () => {
      const lines = ["a", "b", "c", "d", "e"].map((x) => `- [ ] ${x} 📅 2026-12-21`).join("\n");
      const h = await schedule(lines, { settings: { workingHours: "09:00-11:30" } });
      await h.click(fitBtn(h));
      expect(text(h.$(".qx-fit-summary"))).toBe("Proposal: 4 tasks, 1 did not fit");
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Leaving the day]]
    it("closes when another day or section is shown", async () => {
      const h = await schedule(FIXED_DAY);
      const before = h.file("Home");
      await h.click(fitBtn(h));
      await h.click(navBtn(h, "›"));
      await h.click(navBtn(h, "Today"));
      expect(h.$(".qx-fit-bar")).toBeNull();
      expect(blocks(h)).toEqual([]);
      await h.click(fitBtn(h));
      await h.click(h.railItem("My day"));
      await h.click(h.railItem("Schedule"));
      expect(h.$(".qx-fit-bar")).toBeNull();
      expect(h.file("Home")).toBe(before);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#File changed during the preview]]
    it("computes the proposal again when a list file changes", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 a", "09:40–10:10 b"]);
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21\n");
      await h.advance(300);
      expect(blocks(h)).toEqual(["09:00–09:30 b"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview]]
    it("keeps a moved block in place when a list file changes", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21");
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Afternoon");
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21\n- [ ] c 📅 2026-12-21\n");
      await h.advance(300);
      expect(blocks(h)).toEqual(["09:00–09:30 b", "09:40–10:10 c", "14:00–14:30 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Re-fit shows each task once]]
    it("shows a task planned again only as its block", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]", { now: `${DAY}T14:00` });
      expect(rowTitles(tlRow(h, "10:00"))).toEqual(["a"]);
      await h.click(fitBtn(h));
      expect(rowTitles(tlRow(h, "10:00"))).toEqual([]);
      expect(blocks(h)).toEqual(["14:00–14:30 a"]);
      expect(tlRow(h, "14:00").querySelector(".qx-tl-block")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Timetable preview#Early block]]
    it("shows a block before 07:00 in the 07:00 row", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21", { now: `${DAY}T05:00`, settings: { workingHours: "06:00-12:00" } });
      await h.click(fitBtn(h));
      expect(text(tlRow(h, "07:00").querySelector(".qx-tl-block .qx-tl-time"))).toBe("06:00–06:30");
    });
  });

  describe("adjusting the timetable preview", () => {
    const ABC = "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21\n- [ ] c 📅 2026-12-21";

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Drag a block to an hour]]
    it("places a block dragged to an hour there and the others around it", async () => {
      const h = await schedule(ABC);
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["09:00–09:30 a", "09:40–10:10 b", "10:20–10:50 c"]);
      await h.drag(block(h, "c"), tlRow(h, "09:00").querySelector(".qx-tl-slot")!);
      expect(blocks(h)).toEqual(["09:00–09:30 c", "09:40–10:10 a", "10:20–10:50 b"]);
      // a drop on an hour moves the block only; nothing is written
      expect(h.lines("Home")).toEqual(ABC.split("\n"));
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Outside the working hours]]
    it("places a block dragged to 19:00 there, outside the working hours", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      await h.drag(block(h, "a"), tlRow(h, "19:00").querySelector(".qx-tl-slot")!);
      expect(blocks(h)).toEqual(["19:00–19:30 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Remove a block]]
    it("removes a block with ✕ and keeps its task in All day / no time", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21");
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-block-remove")!);
      expect(blocks(h)).toEqual(["09:00–09:30 b"]);
      expect(h.titles(h.$(".qx-timeline-allday")!)).toContain("a");
      expect(h.$(".qx-fit-notfit")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Afternoon]]
    it("moves a block to the afternoon from its menu", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      expect(h.menu.items.map((i) => i.title)).toEqual(["Earlier", "Later", "Morning", "Afternoon", "Not today"]);
      await h.chooseMenu("Afternoon");
      expect(blocks(h)).toEqual(["14:00–14:30 a"]);
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Morning");
      expect(blocks(h)).toEqual(["09:00–09:30 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Moved block keeps its length]]
    it("keeps the length of a block that is moved", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 [estimate::1h30m]");
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Afternoon");
      expect(blocks(h)).toEqual(["14:00–15:30 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Later]]
    it("moves a block one hour later or earlier from its menu", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Later");
      expect(blocks(h)).toEqual(["10:00–10:30 a"]);
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Later");
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Earlier");
      expect(blocks(h)).toEqual(["10:00–10:30 a"]);
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Not today");
      expect(blocks(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Tap on a touch device]]
    it("opens the block's menu on a tap on a touch device", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21", { coarse: true });
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-title")!);
      expect(h.menu.items.map((i) => i.title)).toEqual(["Earlier", "Later", "Morning", "Afternoon", "Not today"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#No dragging on touch]]
    it("does not drag blocks on a touch device", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21", { coarse: true });
      await h.click(fitBtn(h));
      expect(block(h, "a").draggable).toBe(false);
      await h.drag(block(h, "a"), tlRow(h, "19:00").querySelector(".qx-tl-slot")!);
      expect(blocks(h)).toEqual(["09:00–09:30 a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Moved block without room]]
    it("lists a moved block without room under Did not fit", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21", { settings: { workingHours: "09:00-12:00" } });
      await h.click(fitBtn(h));
      await h.click(block(h, "a").querySelector(".qx-tl-block-menu")!);
      await h.chooseMenu("Afternoon");
      expect(blocks(h)).toEqual([]);
      expect(notFit(h)).toEqual(["a"]);
    });
  });

  describe("tasks that did not fit", () => {
    // @tg: verifies:: [[openspec:planning-boards#Tasks that did not fit#List of tasks that did not fit]]
    // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Day is full]]
    it("lists the tasks that did not fit with Move to tomorrow", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21", { now: `${DAY}T17:20` });
      await h.click(fitBtn(h));
      expect(blocks(h)).toEqual(["17:20–17:50 a"]);
      expect(text(h.$(".qx-fit-notfit-head > span"))).toBe("Did not fit");
      expect(notFit(h)).toEqual(["b"]);
      expect(text(h.$(".qx-fit-tomorrow"))).toBe("Move to tomorrow");
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks that did not fit#Move to tomorrow]]
    it("moves them to the next day and keeps the preview open", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21", { now: `${DAY}T17:20` });
      await h.click(fitBtn(h));
      await h.click(h.$(".qx-fit-tomorrow")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21", "- [ ] b 📅 2026-12-22 [postponed::1]"]);
      expect(blocks(h)).toEqual(["17:20–17:50 a"]);
      expect(h.$(".qx-fit-notfit")).toBeNull();
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks that did not fit#Undo the move only]]
    it("undoes Apply and the move in separate steps", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21", { now: `${DAY}T17:20` });
      await h.click(fitBtn(h));
      await h.click(h.$(".qx-fit-tomorrow")!);
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21 ⏰ 17:20 [proposed::yes]", "- [ ] b 📅 2026-12-22 [postponed::1]"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21", "- [ ] b 📅 2026-12-22 [postponed::1]"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21", "- [ ] b 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Tasks that did not fit#Everything fits]]
    it("shows no list when everything fits", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21");
      await h.click(fitBtn(h));
      expect(h.$(".qx-fit-notfit")).toBeNull();
      expect(text(h.$(".qx-fit-summary"))).toBe("Proposal: 1 task");
    });
  });

  describe("events with a proposed time", () => {
    // @tg: verifies:: [[openspec:planning-boards#Events with a proposed time#Proposed event]]
    it("shows a proposed time with a dashed outline and a tooltip", async () => {
      const h = await schedule("- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]");
      const ev = tlRow(h, "10:00").querySelector(".qx-tl-event")!;
      expect(ev.classList).toContain("is-proposed");
      expect(ev.getAttribute("aria-label")).toBe("Proposed time");
    });

    // @tg: verifies:: [[openspec:planning-boards#Events with a proposed time#Chosen time]]
    it("shows a chosen time without the dashed outline", async () => {
      const h = await schedule("- [ ] b 📅 2026-12-21 ⏰ 15:00");
      const ev = tlRow(h, "15:00").querySelector(".qx-tl-event")!;
      expect(ev.classList).not.toContain("is-proposed");
      expect(ev.hasAttribute("aria-label")).toBe(false);
    });
  });
});

describe("deadlines on the planning boards", () => {
  const onDays = (h: Harness, title: string, labels: string[]) => labels.map((l) => bodyTitles(cardFor(h, l)).includes(title));

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Task with a date and a deadline]]
  it("shows a task with a date and a deadline on its date only", async () => {
    const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11" }, settings: { daySpan: 7 } });
    expect(onDays(h, "Report", ["Dec 8", "Dec 9", "Dec 10", "Dec 11"])).toEqual([true, false, false, false]);
    await h.click(h.railItem("My week"));
    await h.click(navBtn(h, "›"));
    expect(onDays(h, "Report", ["Dec 8", "Dec 9", "Dec 10", "Dec 11"])).toEqual([true, false, false, false]);
    await h.click(h.railItem("My month"));
    expect(text(h.$(".qx-month-day-card[data-date='2026-12-08'] .qx-day-card-body"))).toContain("Report");
    expect(h.$(".qx-month-day-card[data-date='2026-12-11']")?.textContent ?? "").not.toContain("Report");
  });

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Deadline-only task]]
  it("shows a deadline-only task on the day of its deadline", async () => {
    const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-11" }, settings: { daySpan: 7 } });
    expect(onDays(h, "Tax return", ["Today", "Dec 10", "Dec 11"])).toEqual([false, false, true]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Multi-day task with a deadline]]
  it("shows a multi-day task with a deadline from its start date to its date", async () => {
    const h = await setup({ files: { Home: "- [ ] Draft 🛫 2026-12-08 📅 2026-12-09 🗓️ 2026-12-11" }, settings: { daySpan: 7 } });
    expect(onDays(h, "Draft", ["Dec 8", "Dec 9", "Dec 10", "Dec 11"])).toEqual([true, true, false, false]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day#Passed deadline on today]]
  it("shows a deadline-only task whose deadline passed on today only", async () => {
    const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-15" }, now: "2026-12-18T10:00", settings: { daySpan: 3 } });
    expect(bodyTitles(cardFor(h, "Today"))).toEqual(["Tax return"]);
    expect(bodyTitles(cardFor(h, "Tomorrow"))).toEqual([]);
    // Auto-postpone leaves it alone
    expect(h.lines("Home")).toEqual(["- [ ] Tax return 🗓️ 2026-12-15"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Tasks on a day]]
  it("shows a deadline-only task in Schedule on its deadline", async () => {
    const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-05 ⏰ 10:00\n- [ ] Report 📅 2026-12-06 🗓️ 2026-12-05 ⏰ 11:00" }, settings: { defaultSection: "schedule" } });
    expect(h.$$(".qx-tl-event .qx-tl-title").map(text)).toEqual(["Tax return"]);
  });
});
