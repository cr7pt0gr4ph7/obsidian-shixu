// @vitest-environment jsdom
// UI tests for openspec/specs/matrix-board/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const MATRIX = { defaultSection: "quadrant" as const };
const quad = (h: Harness, q: string) => h.$(`.sx-quad-card.${q}`)!;
const quadTitles = (h: Harness) => Object.fromEntries(["q1", "q2", "q3", "q4"].map((q) => [q, h.$(`.sx-quad-card.${q}`) ? h.titles(quad(h, q)) : null]));
const pill = (h: Harness, label: string) => h.byText(".sx-filter-pill", label);
const selects = (h: Harness) => h.$$(".sx-quad-filter-sel") as HTMLSelectElement[];

const TASKS = [
  "- [ ] both [important::yes] [urgent::yes]",
  "- [ ] imp [important::yes]",
  "- [ ] urg [urgent::yes]",
  "- [ ] none",
].join("\n");

describe("matrix board", () => {
  describe("quadrants", () => {
    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Task placement]]
    it("shows an urgent, not important task in quadrant Ⅲ", async () => {
      const h = await setup({ files: { Home: "- [ ] call back [urgent::yes]" }, settings: MATRIX });
      expect(h.titles(quad(h, "q3"))).toEqual(["call back"]);
      expect(text(quad(h, "q3").querySelector(".sx-quad-idx"))).toBe("Ⅲ");
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants]]
    it("shows four titled quadrants with open counts, + and zoom buttons, top-level tasks only and No tasks when empty", async () => {
      const h = await setup({ files: { Home: TASKS + "\n  - [ ] sub [important::yes] [urgent::yes]", Work: "- [ ] w [important::yes] [urgent::yes]" }, settings: MATRIX });
      expect(h.$$(".sx-quad-title").map(text)).toEqual(["Important & urgent", "Important, not urgent", "Urgent, not important", "Neither important nor urgent"]);
      expect(quadTitles(h)).toEqual({ q1: ["both", "w"], q2: ["imp"], q3: ["urg"], q4: ["none"] });
      expect(text(quad(h, "q1").querySelector(".sx-col-count"))).toBe("2");
      expect(quad(h, "q1").querySelector(".sx-sec-add-btn")).not.toBeNull();
      expect(quad(h, "q1").querySelector(".sx-quad-zoom")!.getAttribute("title")).toBe("Focus this quadrant");

      const e = await setup({ files: { Home: "- [ ] none" }, settings: MATRIX });
      expect(text(e.$(".sx-quad-card.q1 .sx-quad-body"))).toContain("No tasks");
    });
  });

  describe("changing priority by drag and drop", () => {
    // @tg: verifies:: [[openspec:matrix-board#Changing priority by drag and drop#Drag to quadrant Ⅰ]]
    it("saves both fields when a quadrant Ⅳ task is dropped on quadrant Ⅰ", async () => {
      const h = await setup({ files: { Home: "- [ ] none" }, settings: MATRIX });
      await h.drag(h.row("none"), quad(h, "q1"));
      expect(h.lines("Home")).toEqual(["- [ ] none [important::yes] [urgent::yes]"]);
      expect(h.titles(quad(h, "q1"))).toEqual(["none"]);
      expect(h.notices.at(-1)).toBe('Moved to "Important & urgent"');
    });

    // @tg: verifies:: [[openspec:matrix-board#Changing priority by drag and drop]]
    it("clears the flags when a task is dropped on quadrant Ⅳ", async () => {
      const h = await setup({ files: { Home: "- [ ] both [important::yes] [urgent::yes]" }, settings: MATRIX });
      await h.drag(h.row("both"), quad(h, "q4"));
      expect(h.lines("Home")).toEqual(["- [ ] both"]);
      expect(h.notices.at(-1)).toBe('Moved to "Neither important nor urgent"');
    });
  });

  describe("zooming a quadrant", () => {
    // @tg: verifies:: [[openspec:matrix-board#Zooming a quadrant#Leave with Escape]]
    it("shows the four quadrants again after Escape", async () => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX });
      await h.click(quad(h, "q2").querySelector(".sx-quad-zoom")!);
      expect(h.$$(".sx-quad-card")).toHaveLength(1);
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.$$(".sx-quad-card")).toHaveLength(4);
    });

    // @tg: verifies:: [[openspec:matrix-board#Zooming a quadrant]]
    it("shows only the zoomed quadrant and returns with Back to 2×2", async () => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX });
      await h.click(quad(h, "q2").querySelector(".sx-quad-zoom")!);
      expect(h.$(".sx-quad-grid")!.classList).toContain("is-zoomed");
      expect(quadTitles(h)).toEqual({ q1: null, q2: ["imp"], q3: null, q4: null });
      const back = quad(h, "q2").querySelector(".sx-quad-zoom")!;
      expect(back.getAttribute("title")).toBe("Back to 2×2");
      await h.click(back);
      expect(h.$$(".sx-quad-card")).toHaveLength(4);
    });
  });

  describe("filters", () => {
    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Only one list]]
    it("shows only the tasks of Work after picking it", async () => {
      const h = await setup({ files: { Home: TASKS, Work: "- [ ] report [important::yes]" }, settings: MATRIX });
      expect([...selects(h)[0].options].map((o) => o.text)).toEqual(["All lists", "Home", "Work"]);
      await h.change(selects(h)[0], "Work");
      expect(quadTitles(h)).toEqual({ q1: [], q2: ["report"], q3: [], q4: [] });
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters]]
    it("filters by tag (shared with the tag filter) and by the date pills", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] today 📅 2026-12-05",
            "- [ ] late 📅 2026-12-01 #x",
            "- [ ] monday 📅 2026-11-30",
            "- [ ] week 📅 2026-12-06",
            "- [ ] nextweek 📅 2026-12-08 #x",
            "- [ ] span 🛫 2026-11-20 📅 2026-12-02",
            "- [ ] nov 📅 2026-11-10",
            "- [ ] moved 📅 2026-12-20 [postponed::2]",
            "- [ ] undated #x",
          ].join("\n"),
        },
        settings: { ...MATRIX, autoPostpone: false },
      });
      const shown = () => h.titles(quad(h, "q4")).sort();
      const tagSel = selects(h)[1];
      expect([...tagSel.options].map((o) => o.text)).toEqual(["All tags", "#x (3)"]);
      await h.change(tagSel, "x");
      expect(shown()).toEqual(["late", "nextweek", "undated"]);
      expect(h.view.ctx.activeTag).toBe("x");
      await h.change(selects(h)[1], "");

      await h.click(pill(h, "Today"));
      expect(shown()).toEqual(["late", "monday", "nov", "span", "today"].sort());
      await h.click(pill(h, "This week"));
      expect(shown()).toEqual(["late", "monday", "nov", "span", "today", "week"].sort());
      await h.click(pill(h, "This month"));
      expect(shown()).toEqual(["late", "moved", "nextweek", "span", "today", "week"].sort());
      await h.click(pill(h, "Postponed"));
      expect(shown()).toEqual(["late", "monday", "moved", "nov", "span"].sort());
      await h.click(pill(h, "Dated"));
      expect(shown()).not.toContain("undated");
      expect(shown()).toHaveLength(8);
      await h.click(pill(h, "No date"));
      expect(shown()).toEqual(["undated"]);
      await h.click(pill(h, "All"));
      expect(shown()).toHaveLength(9);
    });
  });

  describe("resetting filters", () => {
    // @tg: verifies:: [[openspec:matrix-board#Resetting matrix filters#Filter by a day]]
    it("shows only tasks on the chosen day, and Reset clears the filter", async () => {
      const h = await setup({ files: { Home: "- [ ] on 📅 2026-12-20\n- [ ] trip 🛫 2026-12-19 📅 2026-12-21\n- [ ] off 📅 2026-12-21" }, settings: MATRIX });
      expect(h.$(".sx-filter-reset")).toBeNull();
      await h.change(h.$(".sx-quad-date-input") as HTMLInputElement, "2026-12-20");
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["on", "trip"]);
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("2 tasks");
      await h.click(h.$(".sx-filter-reset")!);
      expect(h.titles(quad(h, "q4"))).toHaveLength(3);
      expect((h.$(".sx-quad-date-input") as HTMLInputElement).value).toBe("");
      expect(h.$(".sx-filter-reset")).toBeNull();
    });

    // @tg: verifies:: [[openspec:matrix-board#Resetting matrix filters]]
    it("clears list, tag and date filters at once", async () => {
      const h = await setup({ files: { Home: "- [ ] a #t 📅 2026-12-05", Work: "- [ ] b" }, settings: MATRIX });
      await h.change(selects(h)[0], "Home");
      await h.change(selects(h)[1], "t");
      await h.click(pill(h, "Today"));
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("1 task");
      await h.click(h.$(".sx-filter-reset")!);
      expect(selects(h)[0].value).toBe("");
      expect(selects(h)[1].value).toBe("");
      expect(pill(h, "All").classList).toContain("is-active");
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["a", "b"]);
    });
  });

  describe("new task in a quadrant", () => {
    // @tg: verifies:: [[openspec:matrix-board#New task in a quadrant#Add in quadrant Ⅱ]]
    it("opens New task with Important selected", async () => {
      const h = await setup({ files: { Home: "" }, settings: MATRIX });
      await h.click(quad(h, "q2").querySelector(".sx-sec-add-btn")!);
      const selected = [...h.modal.contentEl.querySelectorAll(".sx-pri-pill")].filter((p) => p.getAttribute("aria-checked") === "true");
      expect(selected.map((p) => text(p.querySelector(".sx-pill-label")))).toEqual(["Important"]);
      await h.type(h.modal.contentEl.querySelector(".sx-add-title-inp") as HTMLInputElement, "plan");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] plan [important::yes]"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#New task in a quadrant]]
    it("pre-fills the filtered list and the Today or chosen date", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: MATRIX });
      await h.change(selects(h)[0], "Work");
      await h.click(pill(h, "Today"));
      await h.click(quad(h, "q1").querySelector(".sx-sec-add-btn")!);
      const m = h.modal.contentEl;
      expect((m.querySelector(".sx-field-list") as HTMLSelectElement).value).toBe("Work");
      expect(m.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-05");
      h.modal.close();

      await h.change(h.$(".sx-quad-date-input") as HTMLInputElement, "2026-12-20");
      await h.click(quad(h, "q3").querySelector(".sx-sec-add-btn")!);
      expect(h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-20");
      await h.type(h.modal.contentEl.querySelector(".sx-add-title-inp") as HTMLInputElement, "call");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Work")).toEqual(["- [ ] call 📅 2026-12-20 [urgent::yes]"]);
    });
  });
});
