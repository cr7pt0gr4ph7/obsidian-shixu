// @vitest-environment jsdom
// UI tests for openspec/specs/matrix-board/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { css, setup, text } from "./harness";

const MATRIX = { defaultSection: "matrix" as const };
const quad = (h: Harness, q: string) => h.$(`.qx-quad-card.${q}`)!;
const quadTitles = (h: Harness) => Object.fromEntries(["q1", "q2", "q3", "q4"].map((q) => [q, h.$(`.qx-quad-card.${q}`) ? h.titles(quad(h, q)) : null]));
const pill = (h: Harness, label: string) => h.byText(".qx-filter-pill", label);
const selects = (h: Harness) => h.$$(".qx-quad-filter-sel") as HTMLSelectElement[];
const addIn = (h: Harness, q: string) => h.click(quad(h, q).querySelector(".qx-sec-add-btn")!);
const zoomIn = (h: Harness, q: string) => h.click(quad(h, q).querySelector(".qx-quad-zoom")!);
const selectedPriorities = (h: Harness) =>
  [...h.modal.contentEl.querySelectorAll(".qx-pri-pill")].filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".qx-pill-label")));
const dialogDate = (h: Harness) => h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value;
const dialogList = (h: Harness) => (h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value;
/** Friday 2026-12-18, used by the scenarios that name "today" */
const DEC18 = { now: "2026-12-18T10:00", settings: { ...MATRIX, autoPostpone: false } };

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
      expect(text(quad(h, "q3").querySelector(".qx-quad-idx"))).toBe("Ⅲ");
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Four quadrants]]
    it("shows four numbered, titled quadrants with open counts, + and zoom buttons", async () => {
      const h = await setup({
        files: { Home: TASKS + "\n- [x] done [important::yes] [urgent::yes]" },
        settings: { ...MATRIX, hideDoneByView: { tasks: false, plan: true, month: true } },
      });
      expect(h.$$(".qx-quad-idx").map(text)).toEqual(["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ"]);
      expect(h.$$(".qx-quad-title").map(text)).toEqual(["Important & urgent", "Important, not urgent", "Urgent, not important", "Neither important nor urgent"]);
      expect(quadTitles(h)).toEqual({ q1: ["both", "done"], q2: ["imp"], q3: ["urg"], q4: ["none"] });
      expect(text(quad(h, "q1").querySelector(".qx-col-count"))).toBe("1");
      for (const q of ["q1", "q2", "q3", "q4"]) {
        expect(quad(h, q).querySelector(".qx-sec-add-btn")).not.toBeNull();
        expect(quad(h, q).querySelector(".qx-quad-zoom")!.getAttribute("aria-label")).toBe("Focus this quadrant");
      }
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Checkboxes instead of numbers in batch mode]]
    it("shows the select-all checkbox in place of the number in batch mode, disabled in empty quadrants", async () => {
      const h = await setup({ files: { Home: "- [ ] both [important::yes] [urgent::yes]" }, settings: MATRIX });
      const box = (q: string) => quad(h, q).querySelector<HTMLInputElement>(".qx-quad-head > .qx-batch-all");
      await h.click(h.button("Batch"));
      expect(h.$$(".qx-quad-idx")).toHaveLength(0);
      expect(box("q1")!.disabled).toBe(false);
      for (const q of ["q2", "q3", "q4"]) {
        expect(box(q)!.disabled).toBe(true);
        expect(box(q)!.checked).toBe(false);
      }
      await h.toggle(box("q2")!);
      expect(text(h.$(".qx-batch-count"))).toBe("0 selected");
      await h.toggle(box("q1")!);
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      await h.click(h.button("Exit batch"));
      expect(h.$$(".qx-quad-idx").map(text)).toEqual(["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ"]);
      expect(h.$(".qx-batch-all")).toBeNull();
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Long titles in narrow quadrants]]
    it.each([
      ["desktop", 1200],
      ["phone", 700],
    ])("shortens long quadrant titles with an ellipsis and keeps the other header parts (%s)", async (_, width) => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX, width });
      await h.click(h.button("Batch"));
      const head = quad(h, "q4").querySelector<HTMLElement>(".qx-quad-head")!;
      const title = head.querySelector<HTMLElement>(".qx-quad-title")!;
      expect(title.getAttribute("aria-label")).toBe("Neither important nor urgent");
      expect(css(title)).toMatchObject({ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: "0px" });
      // Only the title gives way: the checkbox, number, count and buttons keep their width
      const others = [...head.children].filter((el) => el !== title);
      expect(others.map((el) => el.className.split(" ")[0])).toEqual(["qx-batch-all", "qx-col-count", "qx-sec-add-btn", "qx-sec-more-btn", "qx-icon-btn"]);
      for (const el of others) expect(css(el).flexShrink, el.className).toBe("0");
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Tasks of all lists]]
    it("shows important and urgent tasks of Work and Home in quadrant Ⅰ", async () => {
      const h = await setup({ files: { Home: "- [ ] h [important::yes] [urgent::yes]", Work: "- [ ] w [important::yes] [urgent::yes]" }, settings: MATRIX });
      expect(h.titles(quad(h, "q1")).sort()).toEqual(["h", "w"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Subtasks are not placed]]
    it("places a task by its own flags and not its subtask's", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] sub [important::yes] [urgent::yes]" }, settings: MATRIX });
      expect(h.titles(quad(h, "q4"))).toEqual(["parent"]);
      expect(h.titles(quad(h, "q1"))).toEqual([]);
      expect(text(quad(h, "q1").querySelector(".qx-col-count"))).toBe("0");
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Sorted by the sort mode]]
    it("lists the earlier date first with Date first", async () => {
      const h = await setup({ files: { Home: "- [ ] later 📅 2026-12-20\n- [ ] sooner 📅 2026-12-10" }, settings: { ...MATRIX, sortMode: "time" } });
      expect(h.titles(quad(h, "q4"))).toEqual(["sooner", "later"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Quadrants#Empty quadrant]]
    it("shows No tasks in an empty quadrant Ⅰ", async () => {
      const h = await setup({ files: { Home: "- [ ] none" }, settings: MATRIX });
      expect(text(h.$(".qx-quad-card.q1 .qx-quad-body"))).toContain("No tasks");
      expect(text(h.$(".qx-quad-card.q4 .qx-quad-body"))).not.toContain("No tasks");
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

    // @tg: verifies:: [[openspec:matrix-board#Changing priority by drag and drop#Drag to quadrant Ⅳ]]
    it("clears both fields and shows a notice when a task is dropped on quadrant Ⅳ", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes] [urgent::yes]" }, settings: MATRIX });
      await h.drag(h.row("a"), quad(h, "q4"));
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.titles(quad(h, "q4"))).toEqual(["a"]);
      expect(h.notices.at(-1)).toBe('Moved to "Neither important nor urgent"');
    });

    // @tg: verifies:: [[openspec:matrix-board#Changing priority by drag and drop#Drag to quadrant Ⅱ]]
    it("makes a quadrant Ⅲ task important and not urgent when dropped on quadrant Ⅱ", async () => {
      const h = await setup({ files: { Home: "- [ ] urg [urgent::yes]" }, settings: MATRIX });
      await h.drag(h.row("urg"), quad(h, "q2"));
      expect(h.lines("Home")).toEqual(["- [ ] urg [important::yes]"]);
      expect(quadTitles(h)).toEqual({ q1: [], q2: ["urg"], q3: [], q4: [] });
      expect(h.notices.at(-1)).toBe('Moved to "Important, not urgent"');
    });
  });

  describe("zooming a quadrant", () => {
    // @tg: verifies:: [[openspec:matrix-board#Zooming a quadrant#Leave with Escape]]
    it("shows the four quadrants again after Escape", async () => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX });
      await zoomIn(h, "q2");
      expect(h.$$(".qx-quad-card")).toHaveLength(1);
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.$$(".qx-quad-card")).toHaveLength(4);
    });

    // @tg: verifies:: [[openspec:matrix-board#Zooming a quadrant#Zoom in]]
    it("shows only quadrant Ⅱ over the whole board after clicking its zoom button", async () => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX });
      expect(quad(h, "q2").querySelector(".qx-quad-zoom")!.getAttribute("aria-label")).toBe("Focus this quadrant");
      await zoomIn(h, "q2");
      expect(h.$(".qx-quad-grid")!.classList).toContain("is-zoomed");
      expect(quadTitles(h)).toEqual({ q1: null, q2: ["imp"], q3: null, q4: null });
    });

    // @tg: verifies:: [[openspec:matrix-board#Zooming a quadrant#Back to 2×2]]
    it("shows the four quadrants again after Back to 2×2", async () => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX });
      await zoomIn(h, "q2");
      const back = quad(h, "q2").querySelector(".qx-quad-zoom")!;
      expect(back.getAttribute("aria-label")).toBe("Back to 2×2 (Esc)");
      await h.click(back);
      expect(h.$(".qx-quad-grid")!.classList).not.toContain("is-zoomed");
      expect(quadTitles(h)).toEqual({ q1: ["both"], q2: ["imp"], q3: ["urg"], q4: ["none"] });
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

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Tag selector]]
    it("offers All tags and #work (3), and picking it filters every board by #work", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work\n- [ ] b #work [important::yes]\n- [ ] c #work [urgent::yes]\n- [ ] d" }, settings: MATRIX });
      const tagSel = selects(h)[1];
      expect([...tagSel.options].map((o) => o.text)).toEqual(["All tags", "#work (3)"]);
      await h.change(tagSel, "work");
      expect(quadTitles(h)).toEqual({ q1: [], q2: ["b"], q3: ["c"], q4: ["a"] });
      expect(h.view.ctx.activeTag).toBe("work");
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Today pill]]
    it("shows the tasks of today, not overdue ones, with Today", async () => {
      const h = await setup({
        files: { Home: "- [ ] today 📅 2026-12-18\n- [ ] late 📅 2026-12-15\n- [x] done 📅 2026-12-15\n- [ ] tomorrow 📅 2026-12-19" },
        ...DEC18,
      });
      await h.click(pill(h, "Today"));
      expect(h.titles(quad(h, "q4"))).toEqual(["today"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Overdue pill]]
    it("shows the open tasks whose date or deadline has passed with Overdue", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-15\n- [ ] c 📅 2026-12-20 🗓️ 2026-12-16\n- [ ] d 📅 2026-12-20 [postponed::2]\n- [x] e 📅 2026-12-15" },
        ...DEC18,
      });
      await h.click(pill(h, "Overdue"));
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["b", "c"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#This week pill]]
    it("shows the tasks of the current week and open overdue ones with This week", async () => {
      const h = await setup({
        files: { Home: "- [ ] mon 📅 2026-12-14\n- [ ] sun 📅 2026-12-20\n- [ ] next 📅 2026-12-21\n- [ ] late 📅 2026-12-10\n- [x] done 📅 2026-12-10" },
        ...DEC18,
      });
      await h.click(pill(h, "This week"));
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["late", "mon", "sun"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#This month pill]]
    it("shows the tasks dated or ending in the current month with This month", async () => {
      const h = await setup({ files: { Home: "- [ ] dec 📅 2026-12-02\n- [ ] span 🛫 2026-11-28 📅 2026-12-03\n- [ ] nov 📅 2026-11-20" }, ...DEC18 });
      await h.click(pill(h, "This month"));
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["dec", "span"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Postponed pill]]
    it("shows only open postponed or overdue tasks with Postponed", async () => {
      const h = await setup({
        files: { Home: "- [ ] moved 📅 2026-12-20 [postponed::2]\n- [ ] late 📅 2026-12-15\n- [x] old 📅 2026-12-15\n- [ ] future 📅 2026-12-20\n- [ ] undated" },
        ...DEC18,
      });
      await h.click(pill(h, "Postponed"));
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["late", "moved"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Dated and No date pills]]
    it("shows only the dated task with Dated and only the undated one with No date", async () => {
      const h = await setup({ files: { Home: "- [ ] dated 📅 2026-12-20\n- [ ] undated" }, settings: MATRIX });
      await h.click(pill(h, "Dated"));
      expect(h.titles(quad(h, "q4"))).toEqual(["dated"]);
      await h.click(pill(h, "No date"));
      expect(h.titles(quad(h, "q4"))).toEqual(["undated"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Dated and undated filter#Task with only a start date]]
    it("shows a task with only a start date with Dated, not with No date", async () => {
      const h = await setup({ files: { Home: "- [ ] planned 🛫 2026-12-08\n- [ ] undated" }, settings: MATRIX });
      await h.click(pill(h, "Dated"));
      expect(h.titles(quad(h, "q4"))).toEqual(["planned"]);
      await h.click(pill(h, "No date"));
      expect(h.titles(quad(h, "q4"))).toEqual(["undated"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Matrix filters#All pill]]
    it("stops filtering by date with All", async () => {
      const h = await setup({ files: { Home: "- [ ] today 📅 2026-12-18\n- [ ] later 📅 2026-12-30\n- [ ] undated" }, ...DEC18 });
      await h.click(pill(h, "Today"));
      expect(h.titles(quad(h, "q4"))).toEqual(["today"]);
      await h.click(pill(h, "All"));
      expect(pill(h, "All").classList).toContain("is-active");
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["later", "today", "undated"]);
    });
  });

  describe("resetting filters", () => {
    // @tg: verifies:: [[openspec:matrix-board#Resetting matrix filters#Filter by a day]]
    it("shows only tasks on the chosen day, and Reset clears the filter", async () => {
      const h = await setup({ files: { Home: "- [ ] on 📅 2026-12-20\n- [ ] trip 🛫 2026-12-19 📅 2026-12-21\n- [ ] off 📅 2026-12-21" }, settings: MATRIX });
      await h.change(h.$(".qx-quad-date-input") as HTMLInputElement, "2026-12-20");
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["on", "trip"]);
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("2 tasks");
      await h.click(h.$(".qx-filter-reset")!);
      expect(h.titles(quad(h, "q4"))).toHaveLength(3);
      expect((h.$(".qx-quad-date-input") as HTMLInputElement).value).toBe("");
      expect(h.$(".qx-filter-reset")).toBeNull();
    });

    // @tg: verifies:: [[openspec:matrix-board#Resetting matrix filters#Match count]]
    it("shows Reset and 5 tasks after picking a list with five tasks", async () => {
      const work = ["- [ ] w1", "- [ ] w2 [important::yes]", "- [ ] w3 [urgent::yes]", "- [ ] w4 [important::yes] [urgent::yes]", "- [ ] w5"].join("\n");
      const h = await setup({ files: { Home: TASKS, Work: work }, settings: MATRIX });
      await h.change(selects(h)[0], "Work");
      expect(h.$(".qx-filter-reset")).not.toBeNull();
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("5 tasks");
    });

    // @tg: verifies:: [[openspec:matrix-board#Resetting matrix filters#Reset clears all filters]]
    it("selects All lists, All tags and All again after Reset", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] invoice #billing 📅 2026-12-06\n- [ ] w" }, settings: MATRIX });
      await h.change(selects(h)[0], "Work");
      await h.change(selects(h)[1], "billing");
      await h.click(pill(h, "This week"));
      expect(h.titles(quad(h, "q4"))).toEqual(["invoice"]);
      await h.click(h.$(".qx-filter-reset")!);
      expect(selects(h)[0].selectedOptions[0].text).toBe("All lists");
      expect(selects(h)[1].selectedOptions[0].text).toBe("All tags");
      expect(pill(h, "All").classList).toContain("is-active");
      expect(h.$(".qx-filter-reset")).toBeNull();
      expect(h.titles(quad(h, "q4")).sort()).toEqual(["h", "invoice", "w"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Resetting matrix filters#No filter]]
    it("shows neither Reset nor a match count without a filter", async () => {
      const h = await setup({ files: { Home: TASKS }, settings: MATRIX });
      expect(h.$(".qx-filter-reset")).toBeNull();
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("");
    });
  });

  describe("new task in a quadrant", () => {
    // @tg: verifies:: [[openspec:matrix-board#New task in a quadrant#Add in quadrant Ⅱ]]
    it("opens New task with Important selected", async () => {
      const h = await setup({ files: { Home: "" }, settings: MATRIX });
      await addIn(h, "q2");
      expect(selectedPriorities(h)).toEqual(["Important"]);
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "plan");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] plan [important::yes]"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#New task in a quadrant#Add in quadrant Ⅰ with filters]]
    it("pre-fills Important & urgent, the filtered list and today", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, ...DEC18 });
      await h.change(selects(h)[0], "Work");
      await h.click(pill(h, "Today"));
      await addIn(h, "q1");
      expect(selectedPriorities(h)).toEqual(["Important & urgent"]);
      expect(dialogList(h)).toBe("Work");
      expect(dialogDate(h)).toBe("2026-12-18");
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "ship");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Work")).toEqual(["- [ ] ship 📅 2026-12-18 [important::yes] [urgent::yes]"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#New task in a quadrant#Add in quadrant Ⅳ with a chosen day]]
    it("pre-fills Normal (no priority) and the chosen day", async () => {
      const h = await setup({ files: { Home: "" }, settings: MATRIX });
      await h.change(h.$(".qx-quad-date-input") as HTMLInputElement, "2026-12-20");
      await addIn(h, "q4");
      expect(selectedPriorities(h)).toEqual(["Normal"]);
      expect(dialogDate(h)).toBe("2026-12-20");
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "call");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] call 📅 2026-12-20"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#New task in a quadrant#Other date pills set no date]]
    it("pre-fills Urgent and no date with This week", async () => {
      const h = await setup({ files: { Home: "" }, settings: MATRIX });
      await h.click(pill(h, "This week"));
      await addIn(h, "q3");
      expect(selectedPriorities(h)).toEqual(["Urgent"]);
      expect(dialogDate(h)).toBe("");
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "ring");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] ring [urgent::yes]"]);
    });
  });
});

describe("deadline-only tasks in the matrix", () => {
  // @tg: verifies:: [[openspec:matrix-board#Dated and undated filter#Deadline-only task]]
  it("shows a deadline-only task with Dated, not with No date", async () => {
    const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-31 [important::yes]\n- [ ] undated [important::yes]" }, settings: MATRIX });
    await h.click(pill(h, "Dated"));
    expect(h.titles(quad(h, "q2"))).toEqual(["Tax return"]);
    await h.click(pill(h, "No date"));
    expect(h.titles(quad(h, "q2"))).toEqual(["undated"]);
  });
});
