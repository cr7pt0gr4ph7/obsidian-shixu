// @vitest-environment jsdom
// UI tests for openspec/specs/planning-boards/spec.md
import { describe, expect, it, vi } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const cards = (h: Harness) => h.$$(".sx-day-card");
const cardTitles = (h: Harness) => cards(h).map((c) => text(c.querySelector(".sx-day-card-title")));
const cardFor = (h: Harness, label: string) => cards(h).find((c) => text(c.querySelector(".sx-day-card-title")).includes(label))!;
const bodyTitles = (card: Element) => [...card.querySelectorAll(".sx-day-card-body > .sx-task")].map((r) => text(r.querySelector(":scope > .sx-task-line .sx-title-text")));
const navBtn = (h: Harness, label: string) => h.byText(".sx-header button", label);
const hmCell = (h: Harness, day: number) => h.$$(".sx-hm-cell:not(.is-blank)").find((c) => text(c.querySelector(".sx-hm-num")) === String(day))!;
const tlRow = (h: Harness, hour: string) => h.$$(".sx-tl-row").find((r) => text(r.querySelector(".sx-tl-label")) === hour)!;
const dateInputs = (h: Harness) => h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]");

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
  });

  describe("multi-day progress badge", () => {
    // @tg: verifies:: [[openspec:planning-boards#Multi-day progress badge#Middle day]]
    it("reads 12/8~12/10 · day 2/3 on December 9", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-08 📅 2026-12-10" }, settings: { daySpan: 7 } });
      const row = h.row("trip", cardFor(h, "Dec 9"));
      expect(text(row.querySelector(".sx-meta-span"))).toBe("12/8~12/10 · day 2/3");
    });

    // @tg: verifies:: [[openspec:planning-boards#Multi-day progress badge]]
    it("appends the time", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-05 📅 2026-12-06 ⏰ 09:15" }, settings: { daySpan: 3 } });
      expect(text(h.row("trip", cardFor(h, "Tomorrow")).querySelector(".sx-meta-span"))).toBe("12/5~12/6 · day 2/2 09:15");
    });
  });

  describe("My day", () => {
    // @tg: verifies:: [[openspec:planning-boards#My day#Day span]]
    it("shows seven day cards after clicking 7 days, also after a restart", async () => {
      const h = await setup({ files: { Home: "" } });
      expect(cards(h)).toHaveLength(3);
      await h.click(h.byText(".sx-seg-btn", "7 days"));
      expect(cards(h)).toHaveLength(7);
      expect(h.saved.daySpan).toBe(7);
      await h.restart();
      expect(cards(h)).toHaveLength(7);
      await h.click(h.byText(".sx-seg-btn", "Today only"));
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

    // @tg: verifies:: [[openspec:planning-boards#My day]]
    it("shows the open count, a + for a new task on that day and tasks in the sort order", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-06\n- [ ] a 📅 2026-12-06 [important::yes]\n- [x] c 📅 2026-12-06 ✅ 2026-12-05" } });
      const tomorrow = cardFor(h, "Tomorrow");
      expect(text(tomorrow.querySelector(".sx-col-count"))).toBe("2");
      expect(bodyTitles(tomorrow)).toEqual(["a", "b"]);
      await h.click(h.$$(".sx-sec-add-btn", tomorrow).at(-1)!);
      expect(dateInputs(h)[1].value).toBe("2026-12-06");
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
    it("collapses cards after the first, but not the first", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-06" } });
      await h.click(h.$(".sx-day-card-head", cardFor(h, "Today"))!);
      expect(bodyTitles(cardFor(h, "Today"))).toEqual(["a"]);
      await h.click(h.$(".sx-day-card-head", cardFor(h, "Tomorrow"))!);
      expect(cardFor(h, "Tomorrow").querySelector(".sx-day-card-body")).toBeNull();
      await h.click(h.$(".sx-day-card-head", cardFor(h, "Tomorrow"))!);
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
      [...(body?.children || [])].filter((el) => !el.classList.contains("sx-addrow")).map((el) =>
        el.classList.contains("sx-task-group-head") ? `# ${text(el)}` : text(el.querySelector(":scope > .sx-task-line .sx-title-text"))
      );

    // @tg: verifies:: [[openspec:planning-boards#Group headers in a day card#Headers in a day card]]
    it("shows group headers in today's card in My day, My week and My month", async () => {
      const h = await setup({ files: { Home: FILE }, settings: { sortMode: "manual", groupTasks: true, groupingRules: RULES } });
      expect(items(cardFor(h, "Today").querySelector(".sx-day-card-body"))).toEqual(EXPECTED);
      await h.click(h.railItem("My week"));
      expect(items(cardFor(h, "(today)").querySelector(".sx-day-card-body"))).toEqual(EXPECTED);
      await h.click(h.railItem("My month"));
      expect(items(h.$(".sx-month-day-card[data-date='2026-12-05'] .sx-day-card-body"))).toEqual(EXPECTED);
    });

    // @tg: verifies:: [[openspec:planning-boards#Group headers in a day card#No headers while the toggle is off]]
    it("shows no group headers while the toggle is off", async () => {
      const h = await setup({ files: { Home: FILE }, settings: { sortMode: "manual", groupingRules: RULES } });
      expect(cardFor(h, "Today").querySelector(".sx-task-group-head")).toBeNull();
      await h.click(h.button("Groups"));
      expect(items(cardFor(h, "Today").querySelector(".sx-day-card-body"))).toEqual(EXPECTED);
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
      expect(text(shelf(h).querySelector(".sx-col-count"))).toBe("1");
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
      await h.click(h.$(".sx-day-card-head", shelf(h))!);
      expect(shelf(h).querySelector(".sx-day-card-body")).toBeNull();
      await h.click(h.$(".sx-day-card-head", shelf(h))!);
      expect(bodyTitles(shelf(h))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card]]
    it("filters the shelf by search and Hide completed", async () => {
      const h = await setup({
        files: { Home: "- [ ] apple 📑\n- [ ] pear 📑\n- [x] plum ✅ 2026-12-01 📑" },
        settings: { hideDoneByView: { tasks: true, plan: true, month: false } },
      });
      expect(bodyTitles(shelf(h)).sort()).toEqual(["apple", "pear"]);
      expect(text(shelf(h).querySelector(".sx-col-count"))).toBe("2");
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
      await h.click(h.$(".sx-day-card-head", shelf(h))!);
      await h.click(h.railItem("My day"));
      expect(shelf(h).querySelector(".sx-day-card-body")).toBeNull();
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
    const line = (row: Element) => row.querySelector(":scope > .sx-task-line")!;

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
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06 📑" }, settings: { emojiShorthands: true } });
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
      if (!h.queryRow("sub")) await h.click(h.$(".sx-chevron", h.row("a"))!);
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
      await h.click(h.button("Shelve", h.$(".sx-batchbar")!));
      expect(h.notices.at(-1)).toBe("Moved 2 tasks to the shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [shelved::yes]", "- [ ] b 📅 2026-12-06 [shelved::yes]"]);
      expect(bodyTitles(shelf(h)).sort()).toEqual(["a", "b"]);

      await h.click(h.button(/^(Batch|Exit batch)$/));
      for (const t of ["a", "b"]) await h.click(line(h.row(t)));
      await h.click(h.button("Unshelve", h.$(".sx-batchbar")!));
      expect(h.notices.at(-1)).toBe("Moved 2 tasks out of the shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-06"]);

      await h.click(h.railItem("My week"));
      await h.click(h.button(/^(Batch|Exit batch)$/));
      await h.click(line(h.row("a")));
      await h.click(h.button("Shelve", h.$(".sx-batchbar")!));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-05 [shelved::yes]");
    });
  });

  describe("day progress", () => {
    // @tg: verifies:: [[openspec:planning-boards#Day progress#Expand the done list]]
    it("reads 1/4 (25%) and lists the completed task after a click", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05\n- [x] done 📅 2026-12-05 ✅ 2026-12-05" } });
      const prog = h.$(".sx-day-progress")!;
      expect(text(h.$(".sx-day-progress-text"))).toBe("1/4 (25%)");
      expect(prog.getAttribute("aria-label")).toContain("Today · Dec 5 Sat");
      expect(h.$(".sx-day-done-list")!.classList).toContain("is-hidden");
      await h.click(prog);
      expect(h.$(".sx-day-done-list")!.classList).not.toContain("is-hidden");
      expect(h.$$(".sx-day-done-title").map(text)).toEqual(["done"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Day progress]]
    it("counts failed tasks toward the total, toggles with Enter and Space and opens a done task in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [-] f 📅 2026-12-05 ❌ 2026-12-05\n- [x] d 📅 2026-12-05 ✅ 2026-12-05" } });
      expect(text(h.$(".sx-day-progress-text"))).toBe("1/3 (33%)");
      const prog = h.$(".sx-day-progress")!;
      await h.press("Enter", {}, prog);
      expect(prog.getAttribute("aria-expanded")).toBe("true");
      expect(h.$$(".sx-day-done-title").map(text).sort()).toEqual(["d", "f"]);
      await h.press(" ", {}, prog);
      expect(prog.getAttribute("aria-expanded")).toBe("false");
      await h.press(" ", {}, prog);
      await h.click(h.byText(".sx-day-done-item", /^.*f/));
      expect((h.detail!.querySelector(".sx-detail-title") as HTMLTextAreaElement).value).toBe("f");
    });
  });

  describe("scrolling to today", () => {
    /** Board 500 px high; today's card `cardHeight` px high, 1000 px below the top of the board's content */
    function fakeBoardLayout(cardHeight: number) {
      const proto = HTMLElement.prototype;
      const rect = vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        const board = this.closest<HTMLElement>(".sx-board");
        const at = (top: number, height: number) => ({ top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON() {} }) as DOMRect;
        if (this.matches(".sx-board")) return at(0, 500);
        if (this.matches(".sx-day-card.is-today") && board) return at(1000 - board.scrollTop, cardHeight);
        return at(0, 0);
      });
      Object.defineProperty(proto, "clientHeight", {
        configurable: true,
        get(this: HTMLElement) {
          return this.matches(".sx-board") ? 500 : 0;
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
        expect(h.$(".sx-board")!.scrollTop).toBe(850); // 1000 - (500 - 200) / 2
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
        const cv = (title: string) => h.row(title).querySelector<HTMLElement>(".sx-task-line")!.style.contentVisibility;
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
        const board = h.$(".sx-board")!;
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
        const board = h.$(".sx-board")!;
        board.scrollTop = 0;
        await h.click(h.railItem("My week"));
        expect(board.scrollTop).toBe(0);
      } finally {
        restore();
      }
    });
  });

  describe("My week", () => {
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

    // @tg: verifies:: [[openspec:planning-boards#My week]]
    it("moves by a week, counts open tasks and accepts drops", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" } });
      await h.click(h.railItem("My week"));
      expect(text(cardFor(h, "Dec 5").querySelector(".sx-col-count"))).toBe("2");
      await h.drag(h.row("a"), cardFor(h, "Dec 3"));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-03");
      await h.click(navBtn(h, "›"));
      expect(cardTitles(h)[0]).toBe("Mon · Dec 7");
      await h.click(navBtn(h, "This week"));
      expect(cardTitles(h)[0]).toBe("Mon · Nov 30");
      await h.click(h.$$(".sx-sec-add-btn", cardFor(h, "Dec 2")).at(-1)!);
      expect(dateInputs(h)[1].value).toBe("2026-12-02");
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
      expect(text(h.$(".sx-title"))).toBe("Dec 2026");
      expect([1, 2, 3, 4, 7, 9].map((d) => hmCell(h, d).className.match(/hm-\d/)![0])).toEqual(["hm-1", "hm-2", "hm-0", "hm-4", "hm-1", "hm-0"]);
      expect(hmCell(h, 9).querySelector(".sx-hm-open-dot")).not.toBeNull();
      expect(hmCell(h, 7).querySelector(".sx-hm-open-dot")).toBeNull();
      expect(text(h.$(".sx-hm-stat"))).toBe("9 done this month");
      expect(text(h.$(".sx-hm-stat-sub"))).toBe("4 active days");
      expect(h.$$(".sx-hm-legend .sx-hm-leg-box")).toHaveLength(5);
      // weeks start on Monday: December 2026 starts on a Tuesday → one blank cell
      expect(h.$$(".sx-hm-cell.is-blank")).toHaveLength(1);

      await h.click(navBtn(h, "‹"));
      expect(text(h.$(".sx-title"))).toBe("Nov 2026");
      expect(text(h.$(".sx-hm-stat"))).toBe("1 done this month");
      await h.click(navBtn(h, "This month"));
      expect(text(h.$(".sx-title"))).toBe("Dec 2026");
      await h.click(hmCell(h, 20));
      expect(hmCell(h, 20).classList).toContain("is-selected");
    });
  });

  describe("My month day stream", () => {
    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Free day]]
    it("shows the selected day without tasks as Free", async () => {
      const h = await setup({ files: { Home: "- [ ] x 📅 2026-12-01" }, settings: { autoPostpone: false } });
      await h.click(h.railItem("My month"));
      const card = h.$(".sx-month-day-card[data-date='2026-12-05']")!;
      expect(card.classList).toContain("is-active-day");
      expect(text(card.querySelector(".sx-col-count"))).toBe("Free");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream]]
    it("lists days with tasks and the days around the selected one, with done/open badges", async () => {
      const h = await setup({
        files: { Home: "- [x] fin 📅 2026-12-01 ✅ 2026-12-10\n- [ ] trip 🛫 2026-12-14 📅 2026-12-15\n- [ ] begin 🛫 2026-12-20\n- [ ] due 📅 2026-12-10" },
        settings: { hideDoneByView: { tasks: true, plan: true, month: false } },
      });
      await h.click(h.railItem("My month"));
      const dates = h.$$(".sx-month-day-card").map((c) => c.dataset.date);
      expect(dates).toEqual(["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-10", "2026-12-14", "2026-12-15", "2026-12-20"]);
      const card = (d: string) => h.$(`.sx-month-day-card[data-date='${d}']`)!;
      expect(text(card("2026-12-10").querySelector(".sx-col-count"))).toBe("1 done · 1 open");
      expect(text(card("2026-12-14").querySelector(".sx-col-count"))).toBe("1 open");
      expect(h.titles(card("2026-12-10")).sort()).toEqual(["due", "fin"]);
      await h.click(h.$$(".sx-sec-add-btn", card("2026-12-20")).at(-1)!);
      expect(dateInputs(h)[1].value).toBe("2026-12-20");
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
      expect(scrolls.some(([cls]) => String(cls).includes("sx-month-stream"))).toBe(true);
      expect(intoView).not.toHaveBeenCalled();
      intoView.mockRestore();
      expect(h.$(".sx-month-day-card[data-date='2026-12-20']")!.classList).toContain("is-active-day");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month selection]]
    it("limits the stream to completed tasks with Completed only", async () => {
      const h = await setup({ files: { Home: "- [x] done ✅ 2026-12-05\n- [-] failed 📅 2026-12-05 ❌ 2026-12-05\n- [ ] open 📅 2026-12-05" } });
      await h.click(h.railItem("My month"));
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, true);
      expect(h.titles(h.$(".sx-month-day-card[data-date='2026-12-05']")!)).toEqual(["done"]);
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
    it("accepts drops on stream cards and copies the shown month's report", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [x] fin ✅ 2026-11-12" } });
      await h.click(h.railItem("My month"));
      await h.drag(h.row("a"), h.$(".sx-month-day-card[data-date='2026-12-06']")!);
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-06 [postponed::1]");
      await h.click(navBtn(h, "‹"));
      await h.click(h.byText(".sx-header button", /Report/));
      expect(h.clipboard.text).toContain("fin");
      expect(h.notices.at(-1)).toBe("Report for Nov 2026 copied to clipboard");
    });
  });

  describe("schedule timeline", () => {
    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Untimed task]]
    it("lists a task without time under All day / no time", async () => {
      const h = await setup({ files: { Home: "- [ ] untimed 📅 2026-12-05\n- [ ] timed 📅 2026-12-05 ⏰ 10:00" } });
      await h.click(h.railItem("Schedule"));
      const allDay = h.$(".sx-timeline-allday")!;
      expect(text(allDay.querySelector(".sx-timeline-allday-head"))).toBe("All day / no time1");
      expect(h.titles(allDay)).toEqual(["untimed"]);
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline#Early task]]
    it("shows a 06:30 task in the 07:00 row with its time", async () => {
      const h = await setup({ files: { Home: "- [ ] early 📅 2026-12-05 ⏰ 06:30\n- [ ] late 📅 2026-12-05 ⏰ 23:45" } });
      await h.click(h.railItem("Schedule"));
      const ev = tlRow(h, "07:00").querySelector(".sx-tl-event")!;
      expect(text(ev.querySelector(".sx-tl-time"))).toBe("06:30");
      expect(text(ev.querySelector(".sx-tl-title"))).toBe("early");
      expect(text(tlRow(h, "23:00").querySelector(".sx-tl-time"))).toBe("23:45");
    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule timeline]]
    it("shows hours 07:00 to 23:00 for one day, sorts events by time in their list's color, and navigates by day", async () => {
      const h = await setup({
        files: { Work: "- [ ] b 📅 2026-12-05 ⏰ 10:45\n- [ ] a 📅 2026-12-05 ⏰ 10:05\n- [ ] next 📅 2026-12-06 ⏰ 08:00" },
        settings: { listColors: { Work: "green" } },
      });
      await h.click(h.railItem("Schedule"));
      expect(h.$$(".sx-tl-label").map(text)).toEqual(Array.from({ length: 17 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`));
      const evs = tlRow(h, "10:00").querySelectorAll(".sx-tl-event");
      expect([...evs].map((e) => text(e.querySelector(".sx-tl-title")))).toEqual(["a", "b"]);
      expect(evs[0].classList).toContain("c-green");
      expect(evs[0].querySelector(".sx-circle")).not.toBeNull();
      expect(text(h.$(".sx-timeline-date"))).toContain("2026-12-05");

      await h.click(navBtn(h, "›"));
      expect(text(h.$(".sx-timeline-date"))).toContain("2026-12-06");
      expect(text(tlRow(h, "08:00").querySelector(".sx-tl-title"))).toBe("next");
      await h.click(navBtn(h, "Today"));
      expect(text(h.$(".sx-timeline-date"))).toContain("2026-12-05");
    });
  });

  describe("current time in the schedule", () => {
    // @tg: verifies:: [[openspec:planning-boards#Current time in the schedule#Current hour]]
    it("highlights the 14:00 row with a line halfway down and scrolls it into view", async () => {
      const spy = vi.spyOn(Element.prototype, "scrollIntoView");
      const h = await setup({ files: { Home: "" }, now: "2026-12-05T14:30" });
      await h.click(h.railItem("Schedule"));
      const row = tlRow(h, "14:00");
      expect(row.classList).toContain("is-now-hour");
      expect((row.querySelector(".sx-tl-nowline") as HTMLElement).style.top).toBe("50%");
      expect(h.$$(".sx-tl-row.is-now-hour")).toHaveLength(1);
      expect(spy.mock.contexts).toContain(row);
      spy.mockRestore();
    });

    // @tg: verifies:: [[openspec:planning-boards#Current time in the schedule]]
    it("shows no current hour on other days", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-05T14:30" });
      await h.click(h.railItem("Schedule"));
      await h.click(navBtn(h, "›"));
      expect(h.$(".sx-tl-row.is-now-hour")).toBeNull();
    });
  });

  describe("schedule interactions", () => {
    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Drag to schedule]]
    it("gives an untimed task dropped on 14:00 the shown date and ⏰ 14:00", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.railItem("Schedule"));
      await h.drag(h.row("a"), tlRow(h, "14:00").querySelector(".sx-tl-slot")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 14:00"]);
      expect(h.notices.at(-1)).toBe("Scheduled for 14:00");

    });

    // @tg: verifies:: [[openspec:planning-boards#Schedule interactions]]
    it("opens New task for an empty slot, the drawer for an event and completes with its circle", async () => {
      const h = await setup({ files: { Home: "- [ ] ev 📅 2026-12-05 ⏰ 09:00" } });
      await h.click(h.railItem("Schedule"));
      await h.click(tlRow(h, "15:00").querySelector(".sx-tl-slot")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(dateInputs(h)[1].value).toBe("2026-12-05");
      expect(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=time]")!.value).toBe("15:00");
      h.modal.close();

      await h.click(tlRow(h, "09:00").querySelector(".sx-tl-title")!);
      expect((h.detail!.querySelector(".sx-detail-title") as HTMLTextAreaElement).value).toBe("ev");
      await h.click(tlRow(h, "09:00").querySelector(".sx-tl-event .sx-circle")!);
      expect(h.lines("Home")).toEqual(["- [x] ev 📅 2026-12-05 ⏰ 09:00 ✅ 2026-12-05"]);
    });
  });
});
