// @vitest-environment jsdom
// UI tests for drops that set what a card stands for: a quadrant, a repeat rule, a person, the shelf, a goal, a day or an
// hour (openspec/specs/{task-rows,task-operations,matrix-board,recurring-board,waiting-for,planning-boards,goals}/spec.md)
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { settle, setup, text } from "./harness";
import { line } from "./helpers";
import { setBatchMode } from "#obsidian-plugin/view/task/batchSelect";

const marked = (h: Harness) => h.$$(".is-drag-over, .is-drop-before, .is-drop-after, .is-drop-into");
const hints = (h: Harness) => h.$$(".qx-drop-hint").map((el) => (el.classList.contains("is-empty") ? null : text(el)));
const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);
const undo = (h: Harness) => h.click(h.$(".qx-undo-btn")!);
const day = (h: Harness, date: string) => h.$(`.qx-day-card[data-date="${date}"]`)!;
const head = (card: Element) => card.querySelector<HTMLElement>(".qx-day-card-head")!;
const board = (section: string, files: Record<string, string>, settings: SetupOptions["settings"] = {}) =>
  setup({ files, settings: { defaultSection: section as "day", autoPostpone: false, ...settings } });

/** Select rows in batch mode */
async function select(h: Harness, ...titles: string[]) {
  await h.click(h.button("Batch", h.header));
  for (const t of titles) await h.click(line(h.row(t)));
}

describe("the hint of a card", () => {
  /** The hints over the left half of `target`'s line while `source` is dragged there, and the drop */
  async function hintsOver(h: Harness, source: string, target: string, drop = false) {
    const drag = await h.dragAcross(h.row(source), line(h.row(target)));
    const shown = hints(h);
    await (drop ? drag.drop() : drag.cancel());
    return shown;
  }

  // @tg: verifies:: [[openspec:task-rows#Drop area hints#What the card does]]
  it("names what a drop on the left half does on each board", async () => {
    const quadrant = await board("matrix", { Home: "- [ ] a\n- [ ] b [important::yes]" });
    expect(await hintsOver(quadrant, "a", "b")).toEqual(["Set priority: Important, not urgent", "Insert as sub-task"]);
    const month = await board("month", { Home: "- [ ] a 📅 2026-12-10\n- [ ] b 📅 2026-12-11\n- [x] c 📅 2026-12-03 ✅ 2026-12-03\n- [ ] d 📅 2026-12-04" }, { hideDoneByView: { month: false } });
    expect((await hintsOver(month, "a", "b"))[0]).toBe("Move to Fri");
    expect((await hintsOver(month, "c", "d"))[0]).toBe("Set completion date to Yesterday");
    const shelf = await board("day", { Home: "- [ ] a 📅 2026-12-05\n- [ ] b [shelved::yes]" });
    expect((await hintsOver(shelf, "a", "b"))[0]).toBe("Move to shelf");
    const schedule = await board("schedule", { Home: "- [ ] a 📅 2026-12-05 ⏰ 09:00\n- [ ] b 📅 2026-12-05" });
    const drag = await schedule.dragAcross(schedule.$(".qx-tl-event")!, line(schedule.row("b")));
    expect(hints(schedule)[0]).toBe("Move to Today, no time");
    await drag.cancel();
  });

  // @tg: verifies:: [[openspec:task-rows#Drop area hints#Existing rule replaced]]
  it("says when a repeat rule is replaced", async () => {
    const h = await board("recurring", { Home: "- [ ] a 🔁 every day\n- [ ] b 🔁 every week\n- [ ] c 🔁 every week" });
    expect((await hintsOver(h, "a", "b"))[0]).toBe("Repeat: Weekly (replaces Daily)");
    expect((await hintsOver(h, "c", "b"))[0]).toBe("Repeat: Weekly");
  });

  // @tg: verifies:: [[openspec:task-rows#Drop area hints#Place in a day's order]]
  it("keeps the general hint on the rows of a day card, except for a completed task", async () => {
    const h = await board("day", { Home: "- [ ] a 📅 2026-12-06\n- [ ] b 📅 2026-12-05\n- [x] c 📅 2026-12-06 ✅ 2026-12-05" }, { daySpan: 3, hideDoneByView: { plan: false } });
    expect((await hintsOver(h, "a", "b"))[0]).toBe("Insert as top-level task");
    expect((await hintsOver(h, "c", "b"))[0]).toBe("Set completion date to Today");
  });
});

describe("dropping on a quadrant", () => {
  // @tg: verifies:: [[openspec:matrix-board#Changing priority by drag and drop#Drop on a row]]
  // @tg: verifies:: [[openspec:task-operations#Drops that set what a card stands for#Subtask on a card]]
  it("gives a subtask dropped on a row the quadrant's priority and makes it a top-level task, in one step", async () => {
    const h = await board("matrix", { Home: "- [ ] p\n  - [ ] s\n- [ ] q [important::yes]" }, { sortMode: "priority" });
    await expand(h, "p");
    await h.drag(h.row("s"), line(h.row("q")));
    expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] s [important::yes]", "- [ ] q [important::yes]"]);
    expect(h.settings.sortMode).toBe("priority");
    expect(h.notices.at(-1)).toBe('Moved to "Important, not urgent"');
    await undo(h);
    expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s", "- [ ] q [important::yes]"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Drops that set what a card stands for#Selection with subtasks]]
  it("asks before the subtasks of a selection become top-level tasks", async () => {
    const h = await board("matrix", { Home: "- [ ] p\n  - [ ] s\n- [ ] q\n- [ ] r [important::yes]" });
    await expand(h, "p");
    await select(h, "s", "q");
    await h.drag(h.row("q"), line(h.row("r")));
    expect(h.modal.titleEl.textContent).toBe("Turn subtasks into top-level tasks?");
    await h.click(h.button("Turn subtasks into top-level tasks", h.modal.contentEl));
    expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] s [important::yes]", "- [ ] q [important::yes]", "- [ ] r [important::yes]"]);
    expect(h.notices.at(-1)).toBe('Moved 2 tasks to "Important, not urgent"');
    expect(h.ctx.batchMode).toBe(true);
  });
});

describe("dropping in Recurring", () => {
  const column = (h: Harness, name: string) => h.$$(".qx-col").find((c) => text(c.querySelector(".qx-col-name")) === name)!;

  // @tg: verifies:: [[openspec:recurring-board#Dragging in Recurring#Drop on another column]]
  it("sets the column's repeat rule", async () => {
    const h = await board("recurring", { Home: "- [ ] a 📅 2026-12-07 🔁 every day\n- [ ] b 🔁 every week" });
    const drag = await h.dragAcross(h.row("a"), column(h, "Weekly").querySelector(".qx-col-body")!);
    expect(marked(h)).toEqual([column(h, "Weekly")]);
    await drag.drop();
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-07 🔁 every week", "- [ ] b 🔁 every week"]);
    expect(h.titles(column(h, "Weekly"))).toEqual(["a", "b"]);
    expect(h.notices).toEqual([]);
    await undo(h);
    expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-07 🔁 every day");
  });

  // @tg: verifies:: [[openspec:recurring-board#Dragging in Recurring#Finer rule of the same column]]
  it("keeps a finer rule of the column", async () => {
    const h = await board("recurring", { Home: "- [ ] a 🔁 every month on the 15th" });
    await h.drag(h.row("a"), column(h, "Monthly").querySelector(".qx-col-head")!);
    expect(h.lines("Home")).toEqual(["- [ ] a 🔁 every month on the 15th"]);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:recurring-board#Dragging in Recurring#Custom]]
  it("refuses a drop on Custom", async () => {
    const h = await board("recurring", { Home: "- [ ] a 🔁 every day\n- [ ] b 🔁 every 2 weeks" });
    for (const target of [column(h, "Custom").querySelector(".qx-col-head")!, line(h.row("b"))]) {
      const drag = await h.dragAcross(h.row("a"), target);
      expect(marked(h)).toEqual([]);
      await drag.drop();
    }
    expect(h.lines("Home")).toEqual(["- [ ] a 🔁 every day", "- [ ] b 🔁 every 2 weeks"]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Dragging in Recurring#Subtask on a column]]
  it("makes a subtask a top-level task with the rule", async () => {
    const h = await board("recurring", { Home: "- [ ] a 🔁 every day\n  - [ ] s\n- [ ] b 🔁 every week" });
    await expand(h, "a");
    await h.drag(h.row("s"), line(h.row("b")));
    expect(h.lines("Home")).toEqual(["- [ ] a 🔁 every day", "- [ ] s 🔁 every week", "- [ ] b 🔁 every week"]);
  });
});

describe("dropping in Waiting for", () => {
  const card = (h: Harness, name: string) => h.$$(".qx-waiting-card").find((c) => text(c.querySelector(".qx-waiting-person")) === name)!;

  // @tg: verifies:: [[openspec:waiting-for#Dragging in Waiting for#Drop on another card]]
  it("lets the task wait for the card's person instead of the one it was dragged from", async () => {
    const h = await board("waiting", { Work: "- [ ] a [waiting::Alice] [since::2026-12-01]\n- [ ] b [waiting::[[Bob]]] [since::2026-12-02]" });
    const drag = await h.dragAcross(h.row("a"), line(h.row("b")));
    expect(hints(h)[0]).toBe("Wait for Bob instead of Alice");
    expect(marked(h)).toEqual([card(h, "Bob")]);
    await drag.drop();
    expect(h.lines("Work")[0]).toBe("- [ ] a [waiting::[[Bob]]] [since::2026-12-05]");
    expect(h.notices).toEqual([]);
    await undo(h);
    expect(h.lines("Work")[0]).toBe("- [ ] a [waiting::Alice] [since::2026-12-01]");
  });

  // @tg: verifies:: [[openspec:waiting-for#Dragging in Waiting for#One of several people]]
  it("replaces only the person of the card it was dragged from", async () => {
    const h = await board("waiting", { Work: "- [ ] a [waiting::Alice, Bob] [since::2026-12-01]\n- [ ] c [waiting::Carol] [since::2026-12-02]" });
    await h.drag(h.$(".qx-task", card(h, "Bob"))!, card(h, "Carol").querySelector(".qx-list-sec-head")!);
    expect(h.store.lists[0].tasks[0]).toMatchObject({ waiting: ["Alice", "Carol"], since: "2026-12-01" });
    await h.drag(h.$(".qx-task", card(h, "Alice"))!, card(h, "Carol").querySelector(".qx-list-sec-head")!);
    expect(h.store.lists[0].tasks[0].waiting).toEqual(["Carol"]);
  });

  // @tg: verifies:: [[openspec:waiting-for#Dragging in Waiting for#Subtask on a card]]
  it("makes a subtask a top-level task that waits for the person", async () => {
    const h = await board("waiting", { Work: "- [ ] p\n  - [ ] s [waiting::Alice] [since::2026-12-01]\n- [ ] b [waiting::Bob] [since::2026-12-02]" });
    await h.drag(h.row("s"), line(h.row("b")));
    expect(h.lines("Work").slice(0, 2)).toEqual(["- [ ] p", "- [ ] s [waiting::Bob] [since::2026-12-05]"]);
  });
});

describe("dropping on the shelf", () => {
  // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#Drop on the shelf]]
  it("shelves a task dropped on the card, and the selection", async () => {
    const h = await board("day", { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05 ⏰ 09:00\n- [ ] c 📅 2026-12-05\n- [ ] z [shelved::yes]" });
    const shelf = h.$(".qx-shelf-card")!;
    const drag = await h.dragAcross(h.row("a"), head(shelf));
    expect(marked(h)).toEqual([shelf]);
    await drag.drop();
    expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-05 [shelved::yes]");
    await select(h, "b", "c");
    await h.drag(h.row("b"), line(h.row("z")));
    expect(h.titles(h.$(".qx-shelf-card")!).sort()).toEqual(["a", "b", "c", "z"]);
    expect(h.lines("Home")[1]).toBe("- [ ] b 📅 2026-12-05 ⏰ 09:00 [shelved::yes]");
    await undo(h);
    expect(h.titles(h.$(".qx-shelf-card")!).sort()).toEqual(["a", "z"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Shelved tasks card#No shelf during a drag]]
  it("does not show the card for a drag while nothing is shelved", async () => {
    const h = await board("day", { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" });
    const drag = await h.dragAcross(h.row("a"), line(h.row("b")));
    expect(h.$(".qx-shelf-card")).toBeNull();
    await drag.cancel();
  });
});

describe("dropping on days", () => {
  // @tg: verifies:: [[openspec:task-rows#Drop indicators#Subtask between the tasks of a day]]
  // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Subtask in a gap of a day card]]
  it("makes a subtask dropped below the tasks of a day card a top-level task of that day", async () => {
    const h = await board("day", { Home: "- [ ] p 📅 2026-12-06\n  - [ ] s\n- [ ] q 📅 2026-12-05" }, { daySpan: 3 });
    await expand(h, "p");
    const drag = await h.dragAcross(h.row("s"), [day(h, "2026-12-05").querySelector(".qx-day-card-body")!, 5]);
    expect(marked(h)).toEqual([h.row("q")]);
    expect(h.row("q").classList).toContain("is-drop-after");
    await drag.drop();
    expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-06", "- [ ] s 📅 2026-12-05 [order::2]", "- [ ] q 📅 2026-12-05 [order::1]"]);
    await undo(h);
    expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-06", "  - [ ] s", "- [ ] q 📅 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Day cards#Drop on the same day]]
  it("moves a task dropped on the header of its own day to the end of the day", async () => {
    const h = await board("day", { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" });
    const today = day(h, "2026-12-05");
    expect(h.titles(today)).toEqual(["a", "b"]);
    await h.drag(h.row("a"), head(today));
    expect(h.titles(day(h, "2026-12-05"))).toEqual(["b", "a"]);
    expect(h.file("Home")).toContain("a 📅 2026-12-05");
  });

  // @tg: verifies:: [[openspec:planning-boards#Day cards#Reschedule notice]]
  it("names the new date of a task dropped on another day card", async () => {
    const h = await board("day", { Home: "- [ ] a 📅 2026-12-05" }, { daySpan: 3 });
    await h.drag(h.row("a"), head(day(h, "2026-12-06")));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1]"]);
    expect(h.notices.at(-1)).toBe("Rescheduled to Tomorrow");
  });

  // @tg: verifies:: [[openspec:planning-boards#My week#Drop in My week]]
  it("reschedules a task dropped on another day of My week", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-14" }, now: "2026-12-14T10:00", settings: { defaultSection: "week", autoPostpone: false } });
    await h.drag(h.row("a"), head(day(h, "2026-12-16")));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-16 [postponed::2]"]);
    expect(h.titles(day(h, "2026-12-16"))).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Month reports and drops#Drop on a stream card]]
  it("reschedules a task dropped on a day card of the month's stream", async () => {
    const h = await board("month", { Home: "- [ ] a 📅 2026-12-10\n- [ ] b 📅 2026-12-21" });
    await h.drag(h.row("a"), head(h.$('.qx-month-day-card[data-date="2026-12-21"]')!));
    expect(h.file("Home")).toContain("a 📅 2026-12-21");
  });

  // @tg: verifies:: [[openspec:planning-boards#Day cards#Subtask on a day card]]
  it("makes a subtask dropped on a day card's header a top-level task of that day", async () => {
    const h = await board("day", { Home: "- [ ] p 📅 2026-12-05\n  - [ ] s" }, { daySpan: 3 });
    await expand(h, "p");
    await h.drag(h.row("s"), head(day(h, "2026-12-06")));
    expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "- [ ] s 📅 2026-12-06"]);
    expect(h.notices.at(-1)).toBe("Rescheduled to Tomorrow");
  });

  // @tg: verifies:: [[openspec:planning-boards#Month reports and drops#Subtask on a day]]
  it("makes a subtask a top-level task of a calendar day in My month", async () => {
    const h = await board("month", { Home: "- [ ] p 📅 2026-12-10\n  - [ ] s\n- [ ] q 📅 2026-12-11" }, { sortMode: "date" });
    await expand(h, "p");
    await h.drag(h.row("s"), line(h.row("q")));
    expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-10", "- [ ] s 📅 2026-12-11", "- [ ] q 📅 2026-12-11"]);
    expect(h.settings.sortMode).toBe("date");
  });
});

describe("dropping a completed task on a day", () => {
  const DONE = "- [x] c 📅 2026-12-05 ✅ 2026-12-05";
  const shown = { hideDoneByView: { plan: false, month: false } };

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Earlier day in My week]]
  it("completes the task on that day and lists it there", async () => {
    const h = await board("week", { Home: DONE }, shown);
    await h.drag(h.row("c"), head(day(h, "2026-12-03")));
    expect(h.lines("Home")).toEqual(["- [x] c 📅 2026-12-03 ✅ 2026-12-03"]);
    expect(h.titles(day(h, "2026-12-03"))).toEqual(["c"]);
    expect(h.notices.at(-1)).toBe("Completion date set to 2026-12-03");
    await undo(h);
    expect(h.lines("Home")).toEqual([DONE]);
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Later day]]
  it("refuses a day after today with a notice", async () => {
    const h = await board("day", { Home: DONE }, { ...shown, daySpan: 3 });
    await h.drag(h.row("c"), day(h, "2026-12-06").querySelector(".qx-day-card-body")!);
    expect(h.lines("Home")).toEqual([DONE]);
    expect(h.notices.at(-1)).toBe("A completed task can't move to a later day");
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#My month]]
  it("changes only the completion date in My month, which lists the task there", async () => {
    const h = await board("month", { Home: DONE + "\n- [ ] q 📅 2026-12-03" }, shown);
    await h.drag(h.row("c"), line(h.row("q")));
    expect(h.lines("Home")[0]).toBe("- [x] c 📅 2026-12-05 ✅ 2026-12-03");
    expect(h.titles(h.$('.qx-month-day-card[data-date="2026-12-03"]')!)).toContain("c");
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Day it was completed on]]
  it("leaves a task dropped on the day it was completed on as it is", async () => {
    const late = "- [x] c 📅 2026-12-03 ✅ 2026-12-05";
    const h = await board("week", { Home: late }, shown);
    await h.drag(h.row("c", day(h, "2026-12-03")), head(day(h, "2026-12-05")));
    expect(h.lines("Home")).toEqual([late]);
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Hour of the day it was completed on]]
  it("changes only the time at another hour of the day it was completed on", async () => {
    const h = await board("week", { Home: "- [x] c 📅 2026-12-03 ⏰ 09:00 ✅ 2026-12-05" }, shown);
    await h.store.dropInTimeline(h.store.lists[0].tasks[0].id, "2026-12-05", 14, "2026-12-05");
    await settle();
    expect(h.lines("Home")).toEqual(["- [x] c 📅 2026-12-03 ⏰ 14:00 ✅ 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Selection with completed tasks]]
  it("leaves out the completed tasks of a selection dropped on a later day", async () => {
    const h = await board("day", { Home: `${DONE}\n- [ ] a 📅 2026-12-05` }, { ...shown, daySpan: 3 });
    await select(h, "a", "c");
    await h.drag(h.row("a"), head(day(h, "2026-12-06")));
    expect(h.lines("Home")[0]).toBe(DONE);
    expect(h.store.lists[0].tasks[1].due).toBe("2026-12-06");
    await h.drag(h.row("a"), head(day(h, "2026-12-05")));
    expect(h.lines("Home")[0]).toBe(DONE);
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Multi-day task]]
  it("keeps the length of a completed multi-day task", async () => {
    const h = await board("week", { Home: "- [x] c 🛫 2026-12-04 📅 2026-12-05 ✅ 2026-12-05" }, shown);
    await h.drag(h.row("c", day(h, "2026-12-05")), head(day(h, "2026-12-02")));
    expect(h.lines("Home")).toEqual(["- [x] c 🛫 2026-12-01 📅 2026-12-02 ✅ 2026-12-02"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Dropping a completed task on a day#Completed task without a date]]
  it("gives a completed task without a date the completion date alone", async () => {
    const h = await board("week", { Home: "- [x] c ✅ 2026-12-05" }, shown);
    await h.drag(h.row("c"), head(day(h, "2026-12-03")));
    expect(h.lines("Home")).toEqual(["- [x] c ✅ 2026-12-03"]);
    expect(h.titles(day(h, "2026-12-03"))).toEqual(["c"]);
    const id = h.store.lists[0].tasks[0].id;
    // In the timeline: another hour of the same day, another day, and a day after today
    await h.store.dropInTimeline(id, "2026-12-03", 9);
    await settle();
    expect(h.lines("Home")).toEqual(["- [x] c ⏰ 09:00 ✅ 2026-12-03"]);
    await h.store.dropInTimeline(id, "2026-12-04", "keep");
    await settle();
    expect(h.lines("Home")).toEqual(["- [x] c ⏰ 09:00 ✅ 2026-12-04"]);
    expect(await h.store.dropInTimeline(id, "2026-12-06", 9)).toBe(0);
  });
});

describe("dropping in Schedule", () => {
  const slot = (h: Harness, hour: number) => h.$(`.qx-tl-slot[data-hour="${hour}"]`)!;
  const event = (h: Harness, title: string) => h.$$(".qx-tl-event").find((e) => text(e.querySelector(".qx-tl-title")) === title)!;
  const files = (l: string) => ({ Home: l });

  // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Drop on All day]]
  it("removes the time of a task dropped on All day", async () => {
    const h = await board("schedule", files("- [ ] a 📅 2026-12-05 ⏰ 09:20"));
    const area = h.$(".qx-timeline-allday")!;
    const drag = await h.dragAcross(event(h, "a"), h.$(".qx-timeline-allday-head")!);
    expect(marked(h)).toEqual([area]);
    await drag.drop();
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    expect(h.titles(area)).toEqual(["a"]);
    expect(h.notices.at(-1)).toBe("Rescheduled to Today");
  });

  // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Drop notice and full hour]]
  it("gives a task dropped on another hour the full hour", async () => {
    const h = await board("schedule", files("- [ ] a 📅 2026-12-05 ⏰ 09:20"));
    await h.drag(event(h, "a"), slot(h, 16));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 16:00"]);
    expect(h.notices.at(-1)).toBe("Scheduled for 16:00");
  });

  // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Same hour keeps the minutes]]
  it("keeps the minutes in the same hour", async () => {
    const h = await board("schedule", files("- [ ] a 📅 2026-12-05 ⏰ 09:20"));
    await h.drag(event(h, "a"), slot(h, 9));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 09:20"]);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Multi-day and shelved tasks]]
  it("keeps the length of a multi-day task and takes a task off the shelf", async () => {
    const h = await board("schedule", files("- [ ] a 🛫 2026-12-04 📅 2026-12-06\n- [ ] b 📅 2026-12-05 [shelved::yes]"));
    await h.drag(h.row("a"), slot(h, 10));
    await h.drag(h.row("b"), slot(h, 11));
    expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-04 📅 2026-12-06 ⏰ 10:00", "- [ ] b 📅 2026-12-05 ⏰ 11:00"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Schedule interactions#Subtask on an hour]]
  it("makes a subtask a top-level task of the hour", async () => {
    const h = await board("schedule", files("- [ ] p 📅 2026-12-05\n  - [ ] s"));
    await expand(h, "p");
    await h.drag(h.row("s"), slot(h, 14));
    expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "- [ ] s 📅 2026-12-05 ⏰ 14:00"]);
    expect(h.notices.at(-1)).toBe("Scheduled for 14:00");
  });

  // @tg: verifies:: [[openspec:task-operations#Dragging a batch selection#Selection onto an hour]]
  it("gives the whole selection the hour", async () => {
    const h = await board("schedule", files("- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05"));
    // "Schedule" has no batch button; the selection comes from the store of the view
    setBatchMode(h.ctx, true);
    await h.advance(0);
    for (const t of ["a", "b"]) await h.click(line(h.row(t)));
    await h.drag(h.row("a"), slot(h, 14));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 14:00", "- [ ] b 📅 2026-12-05 ⏰ 14:00"]);
    expect(h.notices.at(-1)).toBe("Scheduled 2 tasks for 14:00");
    await undo(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
  });
});

describe("dropping on the timeline", () => {
  const LAYOUT = { weekLayout: "board" as const };

  // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Drop on a day's heading]]
  it("moves a task dropped on a day's heading there and keeps its time", async () => {
    const h = await board("week", { Home: "- [ ] a 📅 2026-12-03 ⏰ 10:20" }, LAYOUT);
    const heading = h.$('.qx-tlb-head[data-date="2026-12-04"]')!;
    const drag = await h.dragAcross(h.$(".qx-tlb-item")!, heading);
    expect(marked(h)).toEqual([heading]);
    await drag.drop();
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-04 ⏰ 10:20 [postponed::1]"]);
    expect(h.notices.at(-1)).toBe("Rescheduled to Yesterday, 10:20");
  });

  // @tg: verifies:: [[openspec:planning-boards#Shelf in the board layout#Subtasks from the shelf]]
  it("makes a subtask of a shelved task a top-level task of the day", async () => {
    const h = await board("week", { Home: "- [ ] p [shelved::yes]\n  - [ ] s" }, LAYOUT);
    await expand(h, "p");
    await h.drag(h.row("s"), h.$('.qx-tlb-cell[data-date="2026-12-04"][data-hour="10"]')!);
    expect(h.lines("Home")).toEqual(["- [ ] p [shelved::yes]", "- [ ] s 📅 2026-12-04 ⏰ 10:00"]);
  });
});

describe("dropping in the kanban layout", () => {
  const LAYOUT = { boardLayout: "kanban" as const, defaultSection: "all" as const };
  const col = (h: Harness, name: string) => h.$$(".qx-col").find((c) => text(c.querySelector(".qx-col-name")) === name)!;

  // @tg: verifies:: [[openspec:list-boards#Kanban layout#Drop on a row of the column All]]
  it("places a task dropped on a row of All before it in that row's list", async () => {
    const h = await board("all", { Home: "- [ ] a\n- [ ] p\n  - [ ] s", Work: "- [ ] x\n- [ ] y" }, LAYOUT);
    const all = col(h, "All");
    const drag = await h.dragAcross(h.row("a", all), line(h.row("y", all)));
    expect(hints(h)[0]).toBe("Insert as top-level task");
    expect(marked(h)).toEqual([h.row("y", all)]);
    await drag.drop();
    expect(h.lines("Work")).toEqual(["- [ ] x", "- [ ] a", "- [ ] y"]);
    await expand(h, "p");
    await h.drag(h.row("s", col(h, "All")), line(h.row("x", col(h, "All"))));
    expect(h.lines("Work")).toEqual(["- [ ] s", "- [ ] x", "- [ ] a", "- [ ] y"]);
  });

  // @tg: verifies:: [[openspec:list-boards#Drag and drop in list boards#End of a kanban column]]
  it("shows a line at the end of a column over its Add task line and places the task there", async () => {
    const h = await board("all", { Home: "- [ ] a", Work: "- [ ] x\n- [ ] y" }, LAYOUT);
    const foot = col(h, "Work").querySelector<HTMLElement>(".qx-col-foot")!;
    const drag = await h.dragAcross(h.row("a", col(h, "Home")), foot);
    expect(marked(h)).toEqual([foot]);
    expect(foot.classList).toContain("is-drop-before");
    await drag.drop();
    expect(h.lines("Work")).toEqual(["- [ ] x", "- [ ] y", "- [ ] a"]);
  });
});

describe("dropping on goals", () => {
  // @tg: verifies:: [[openspec:goals#Dropping tasks on a goal card#Drop on another goal]]
  // @tg: verifies:: [[openspec:goals#Dropping tasks on a goal card#Past goal]]
  it("links the task to the goal, not to a past one", async () => {
    const h = await board("goals", {
      Home: "- [ ] a [goal::[[Ship]]]\n- [ ] p\n  - [ ] s [goal::[[Ship]]]",
      "Projects/Goals/Ship.md": "",
      "Projects/Goals/Learn.md": "",
      "Projects/Goals/Old.md": "---\nstate: reached\n---\n",
    });
    const card = (name: string) => h.$(`.qx-goal-card[data-goal="${name}"]`)!;
    const row = (title: string) => h.$$(".qx-goal-task", card("Ship")).find((r) => text(r.querySelector(".qx-title-text")) === title)!;
    const drag = await h.dragAcross(row("a"), card("Learn"));
    expect(marked(h)).toEqual([card("Learn")]);
    await drag.drop();
    expect(h.lines("Home")[0]).toBe("- [ ] a [goal::[[Ship]]] [goal::[[Learn]]]");
    expect(h.notices.at(-1)).toBe('Linked 1 task to "Learn"');
    await h.drag(row("s"), card("Learn"));
    expect(h.lines("Home").slice(1)).toEqual(["- [ ] p", "  - [ ] s [goal::[[Ship]]] [goal::[[Learn]]]"]);
    const old = card("Old") as HTMLElement | null;
    if (old) {
      const over = await h.dragAcross(row("a"), old);
      expect(marked(h)).toEqual([]);
      await over.cancel();
    }
  });
});

describe("dragging rows", () => {
  // @tg: verifies:: [[openspec:task-rows#Dragging tasks#Dragging in batch mode]]
  it("is possible in batch mode too", async () => {
    const h = await board("all", { Home: "- [ ] a\n- [ ] b" });
    expect(h.row("a").draggable).toBe(true);
    await h.click(h.button("Batch", h.header));
    expect(h.row("a").draggable).toBe(true);
  });

  // One place per kind of target; "Recurring", "Waiting for" and goal cards, and what each drop changes, are tested above
  // @tg: verifies:: [[openspec:task-rows#Dragging tasks#Drop targets]]
  it.each<[string, SetupOptions["settings"], [name: string, selector: string][]]>([
    ["all", {}, [["a list section", '.qx-list-section[data-list="Work"]'], ["the end of a list", '.qx-list-section[data-list="Work"] .qx-addrow'], ["a list in the sidebar", "Work"], ["a tag in the sidebar", "work"], ["My day in the sidebar", "My day"]]],
    ["all", { boardLayout: "kanban" }, [["a list column", '.qx-col[data-list="Work"]']]],
    ["day", { daySpan: 3 }, [["a day card", '.qx-day-card[data-date="2026-12-06"] .qx-day-card-head'], ["the shelf", ".qx-shelf-card"]]],
    ["month", {}, [["a calendar day", '.qx-hm-cell[data-date="2026-12-21"]']]],
    ["week", { weekLayout: "board" }, [["a heading of the timeline", '.qx-tlb-head[data-date="2026-12-04"]'], ["the All day strip of the timeline", '.qx-tlb-chips[data-date="2026-12-04"]']]],
    ["schedule", {}, [["an hour", '.qx-tl-slot[data-hour="14"]'], ["the area without a time", ".qx-timeline-allday-head"]]],
    ["matrix", {}, [["a quadrant", ".qx-quad-card"]]],
  ])("takes a task on the targets of %s %o", async (section, settings, targets) => {
    const h = await board(section, { Home: "- [ ] a 📅 2026-12-05\n- [ ] s [shelved::yes]", Work: "- [ ] w #work" }, settings);
    for (const [name, where] of targets) {
      const target = where.startsWith(".") ? h.$(where) : h.railItem(where);
      expect(target, name).toBeTruthy();
      const row = section === "week" ? h.$(".qx-tlb-item")! : h.row("a");
      const drag = await h.dragAcross(row, target!);
      expect(marked(h).length, name).toBeGreaterThan(0);
      await drag.cancel();
      expect(marked(h), name).toEqual([]);
    }
  });
});

describe("switching to manual sorting", () => {
  // @tg: verifies:: [[openspec:task-operations#Notice of the switch to manual sorting#Drop that switches]]
  it("says so once, and not while the sorting is manual already", async () => {
    const h = await board("all", { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, { sortMode: "priority" });
    await h.drag(h.row("c"), line(h.row("a")));
    expect(h.settings.sortMode).toBe("manual");
    expect(h.notices).toEqual(["Sort mode: Manual"]);
    await h.drag(h.row("b"), line(h.row("c")));
    expect(h.notices).toEqual(["Sort mode: Manual"]);
  });
});
