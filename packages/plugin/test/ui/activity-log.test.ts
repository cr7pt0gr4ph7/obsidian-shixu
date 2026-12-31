// @vitest-environment jsdom
// UI tests for openspec/specs/activity-log/spec.md (change activity-log)
import { describe, expect, it } from "vitest";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import { settle, Harness, setup, text } from "./harness";
import { line } from "./helpers";
import { activityButton, DEFAULT_DELETED, DEFAULT_LOG, deletedFile, flush, historyFile, historyViews, openSection, shownHistoryView } from "./history";

const LIST = { defaultSection: "list", autoPostpone: false };
const log = (h: Harness, path = DEFAULT_LOG) => historyFile(h, path) ?? "";

const openActivity = (h: Harness) => openSection(h, "Activity");
const entries = (h: Harness) => h.$$(".qx-log-entry");
/** "HH:MM sentence" of each entry shown, in order */
const entryTexts = (h: Harness) => entries(h).map((e) => `${text(e.querySelector(".qx-log-time"))} ${text(e.querySelector(".qx-log-text"))}`);
function entry(h: Harness, sentence: string | RegExp): HTMLElement {
  const hit = entries(h).find((e) => {
    const t = text(e.querySelector(".qx-log-text"));
    return typeof sentence === "string" ? t === sentence : sentence.test(t);
  });
  if (!hit) throw new Error(`No entry ${sentence} (have: ${entryTexts(h).join(" | ")})`);
  return hit;
}

/** Boot with an activity log in the plugin's folder */
async function withLog(opts: Parameters<typeof setup>[0], content: string) {
  const h = await setup({ ...opts, open: false });
  h.vault.seedHidden(DEFAULT_LOG, content);
  await h.openView();
  await flush(h);
  return h;
}

/** Find a task by title and run a store operation on it, as the view does */
const id = (h: Harness, title: string) => {
  for (const l of h.store.lists) {
    const stack = [...l.tasks];
    while (stack.length) {
      const t = stack.shift()!;
      if (t.title === title) return t.id;
      stack.push(...t.children);
    }
  }
  throw new Error(`No task ${title}`);
};

async function complete(h: Harness, title: string) {
  await h.click(line(h.row(title)).querySelector(".qx-circle")!);
  await flush(h);
}

async function batch(h: Harness, titles: string[], action: () => Promise<void>) {
  await h.click(h.button(/^(Batch|Exit batch)$/));
  for (const t of titles) await h.click(line(h.row(t)));
  await action();
  await flush(h);
}

describe("activity log", () => {
  describe("logging changes", () => {
    // @tg: verifies:: [[openspec:activity-log#Logging changes#Completing a task]]
    it("shows the completion under its day with its time and list", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice" }, settings: LIST, now: "2026-12-20T14:02" });
      await complete(h, "Send invoice");
      await openActivity(h);
      const day = h.$(".qx-history-day")!;
      expect(day.dataset.day).toBe("2026-12-20");
      expect(entryTexts(h)).toEqual(['14:02 Completed "Send invoice"']);
      expect(text(entry(h, 'Completed "Send invoice"').querySelector(".qx-history-list"))).toBe("Work");
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Batch action]]
    it("logs a batch move of twelve tasks as one entry that expands to them", async () => {
      const titles = Array.from({ length: 12 }, (_, i) => `t${i + 1}`);
      const h = await setup({ files: { Home: titles.map((t) => `- [ ] ${t}`).join("\n"), Work: "" }, settings: LIST });
      await batch(h, titles, () => h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Work"));
      await openActivity(h);
      expect(entryTexts(h).map((t) => t.slice(6))).toEqual(["Moved 12 tasks to Work"]);
      await h.click(entry(h, "Moved 12 tasks to Work").querySelector(".qx-log-toggle")!);
      expect(h.$$(".qx-log-task .qx-log-open").map(text)).toEqual(titles);
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Automatic postponing]]
    it("logs one entry for automatic postponing, with each task's dates", async () => {
      const h = await setup({
        files: { Home: ["a", "b", "c", "d"].map((t) => `- [ ] ${t} 📅 2026-12-18`).join("\n") },
        settings: { defaultSection: "list" },
        now: "2026-12-20T09:00",
      });
      await flush(h);
      await openActivity(h);
      expect(entryTexts(h)).toEqual(["09:00 Auto-postponed 4 tasks to today"]);
      await h.click(h.$(".qx-log-toggle")!);
      expect(h.$$(".qx-log-task .qx-log-change").map(text)).toEqual(Array(4).fill("2026-12-18 → 2026-12-20"));
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Deleting a list]]
    it("logs deleting a list with its number of tasks", async () => {
      const h = await setup({ files: { Old: "- [ ] a\n- [ ] b\n- [ ] c", Home: "" }, settings: LIST });
      await h.contextmenu(h.railItem("Old"));
      await h.chooseMenu("Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      await flush(h);
      await openActivity(h);
      expect(entryTexts(h).map((t) => t.slice(6))).toEqual(['Deleted list "Old" (3 tasks)']);
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Undo is logged]]
    it("logs undo above the change it undid", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      await complete(h, "a");
      await h.click(h.$(".qx-undo-btn")!);
      await flush(h);
      await openActivity(h);
      expect(entryTexts(h).map((t) => t.slice(6))).toEqual(['Undone: complete "a"', 'Completed "a"']);
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Emptying Recently deleted]]
    it("logs emptying Recently deleted with the number of tasks only", async () => {
      const h = await setup({ open: false });
      h.vault.seedHidden(DEFAULT_DELETED, deletedFile(["a", "b", "c", "d", "e"].map((t, i): [string, string, string[]] => [`2026-12-04 1${i}:00`, "Home", [`- [ ] ${t}`]])));
      await h.openView();
      await openSection(h, "Recently deleted");
      await h.click(h.button("Empty", h.header));
      await h.click(h.button("Empty", h.modal.contentEl));
      await flush(h);
      await openActivity(h);
      expect(entryTexts(h).map((t) => t.slice(6))).toEqual(["Removed 5 deleted tasks for good"]);
      expect(log(h)).toContain("purge 5 tasks");
      expect(log(h)).not.toMatch(/"a"|"b"/);
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Edit in the editor]]
    it("logs nothing for a change made in the editor", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06" }, settings: LIST });
      await h.vault.externalModify("Projects/Tasks/Home.md", "# Home\n\n- [ ] a 📅 2026-12-09\n");
      await h.advance(500);
      await openActivity(h);
      expect(entries(h)).toHaveLength(0);
      expect(log(h)).toBe("");
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Every undoable change]]
    describe("every undoable change and its undo", () => {
      type Case = [name: string, run: (h: Harness) => Promise<unknown>, sentence: string, undone: string, line: string | RegExp];
      const cases: Case[] = [
        ["edit through the API", (h) => h.plugin.api.update("Home#a", { title: "z" }), 'Edited "z"', 'edit "z"', 'edit "z" [list:: Home]'],
        ["date through the API", (h) => h.plugin.api.update("Home#a", { date: "2026-12-12" }), 'Rescheduled "a"', 'reschedule "a"', 'reschedule "a" [list:: Home] [from:: 2026-12-10] [to:: 2026-12-12] [postponed:: 0 → 2]'],
        ["list through the API", (h) => h.plugin.api.update("Home#a", { list: "Work" }), 'Moved "a" to Work', 'move "a" to "Work"', 'move "a" [from:: Home] [to:: Work]'],
        ["fields and list through the API", (h) => h.plugin.api.update("Home#a", { date: "2026-12-12", list: "Work" }), 'Edited "a"', 'edit "a"', 'edit "a" [list:: Work] [from:: Home] [date:: 2026-12-10 → 2026-12-12] [postponed:: 0 → 2]'],
        ["status through the API", (h) => h.plugin.api.setStatus("Home#a", "failed"), 'Marked "a" as failed', 'mark "a" as failed', 'fail "a" [list:: Home] [from:: open] [to:: failed]'],
        ["block id through the API", (h) => h.plugin.api.pin("Home#a"), 'Gave "a" a block id', 'give "a" a block id', 'pin "a" [list:: Home]'],
        ["drop in the timeline", (h) => h.store.dropInTimeline(id(h, "a"), "2026-12-12", 9), 'Rescheduled "a"', 'reschedule "a"', 'reschedule "a" [list:: Home] [from:: 2026-12-10] [to:: 2026-12-12] [postponed:: 0 → 2]'],
        ["another hour in the timeline", (h) => h.store.dropInTimeline(id(h, "a"), "2026-12-10", 9), 'Rescheduled "a"', 'reschedule "a"', 'reschedule "a" [list:: Home]\n'],
        ["block moved within its list", (h) => h.store.moveBlock([id(h, "a"), id(h, "b")], "Home"), "Reordered 2 tasks", "reorder 2 tasks", 'reorder 2 tasks\n  - "a" [list:: Home]\n  - "b" [list:: Home]'],
        ["block moved to another list", (h) => h.store.moveBlock([id(h, "a")], "Work"), 'Moved "a" to Work', 'move "a" to "Work"', 'move "a" [from:: Home] [to:: Work]'],
        ["day order of a block", (h) => h.store.reorderDayBlock([id(h, "a"), id(h, "b")], [id(h, "a")]), 'Reordered "a"', 'reorder "a"', 'reorder "a" [list:: Home]'],
        ["priority with the keyboard", (h) => h.store.batchSetPriority([id(h, "a"), id(h, "b")], () => ({ important: true, urgent: false })), "Edited 2 tasks", "edit 2 tasks", "edit 2 tasks"],
        ["cut and paste", (h) => h.store.pasteTasks({ cutIds: [id(h, "a")], list: "Work", date: "2026-12-12" }), 'Pasted "a"', 'paste "a"', 'paste "a" [list:: Work] [from:: Home] [date:: 2026-12-10 → 2026-12-12] [postponed:: 0 → 2]'],
        ["copy and paste", (h) => h.store.pasteTasks({ newTasks: parseMarkdown("- [ ] n 📅 2026-12-01\n- [ ] m"), list: "Work", date: "2026-12-12" }), "Pasted 2 tasks", "paste 2 tasks", 'paste 2 tasks\n  - "n" [list:: Work]\n  - "m" [list:: Work]'],
        ["added blocker", (h) => h.store.addBlocker(id(h, "a"), id(h, "w")), 'Added a blocker to "a"', 'add a blocker to "a"', 'add-blocker "a" [list:: Home]'],
        ["removed blocker", (h) => h.store.removeBlocker(id(h, "full"), "Work#^w1"), 'Removed a blocker of "full"', 'remove a blocker of "full"', 'remove-blocker "full"'],
        ["waiting", (h) => h.store.addWaiting(id(h, "a"), "Bob"), 'Marked "a" as waiting', 'mark "a" as waiting', 'waiting "a"'],
        ["person removed", (h) => h.store.removeWaiting(id(h, "full"), "Bob"), 'Edited "full"', 'edit "full"', 'edit "full"'],
        ["since date", (h) => h.store.setWaitingSince(id(h, "full"), "2026-12-02"), 'Edited "full"', 'edit "full"', 'edit "full"'],
        ["answer received", (h) => h.store.answerReceived(id(h, "full")), 'Ended the waiting of "full"', 'end the waiting of "full"', 'answer-received "full"'],
        ["follow up", (h) => h.store.followUp(id(h, "a"), "2026-12-12"), 'Followed up on "a"', 'follow up on "a"', 'follow-up "a" [list:: Home] [date:: 2026-12-10 → 2026-12-12]'],
        ["added link", (h) => h.store.addLink(id(h, "a"), "[[X]]"), 'Added a link to "a"', 'add a link to "a"', 'add-link "a"'],
        ["removed link", (h) => h.store.removeLink(id(h, "full"), "[[Note]]"), 'Removed a link from "full"', 'remove a link from "full"', 'remove-link "full"'],
        ["subtask to link", (h) => h.store.convertToLink(id(h, "[[Sub]]")), 'Converted "[[Sub]]" to a link', 'convert "[[Sub]]" to a link', "convert-to-link"],
        ["link to subtask", (h) => h.store.convertToSubtask(id(h, "full"), "[[Note]]"), 'Converted a link of "full" to a subtask', 'convert a link of "full" to a subtask', "convert-to-subtask"],
        ["order of subtasks and links", (h) => h.store.reorderItem(id(h, "full"), id(h, "s2"), id(h, "[[Sub]]"), false), 'Reordered "s2"', 'reorder "s2"', 'reorder "s2" [list:: Home]'],
        ["goals of a list", (h) => h.store.setListGoals("Home", [h.store.goals[0]]), 'Changed the goals of list "Home"', 'link list "Home" to goals', 'link-list-goals "Home"'],
        ["goal of a selection", (h) => h.store.batchAddGoal([id(h, "a")], h.store.goals[0]), 'Linked 1 task to "Ship"', 'link 1 task to "Ship"', 'link-goal 1 task [goal:: Ship]\n  - "a" [list:: Home]'],
        ["focus time", (h) => h.store.addSpent(h.store.refOf(h.store.lists[0], h.store.find(id(h, "a"))!.task), 25), 'Recorded focus on "a"', 'record focus on "a"', 'record-focus "a" [list:: Home] [time:: 25m]'],
        ["Fit my day", (h) => h.store.applyTimetable(new Map([[id(h, "a"), "09:00"]]), []), "Fit my day: 1 task", "fit my day (1 task)", 'fit-my-day 1 task\n  - "a" [list:: Home]'],
        ["selection dropped on a list", (h) => h.store.batchMoveTo([id(h, "a"), id(h, "b"), id(h, "w")], "Work", null), "Moved 2 tasks to Work", 'move 2 tasks to "Work"', 'move 2 tasks [to:: Work]\n  - "a" [from:: Home]\n  - "b" [from:: Home]'],
        ["selection dropped among subtasks", (h) => h.store.batchMoveSubtasks([id(h, "[[Sub]]"), id(h, "s2")], id(h, "a"), null), 'Moved 2 tasks under "a"', 'move 2 subtasks under "a"', "move-subtask 2 tasks [parent:: a]"],
        ["selection dropped on a task", (h) => h.store.nestTasks([id(h, "b")], id(h, "a")), 'Moved "b" under "a"', 'move "b" under "a"', 'move-subtask "b" [list:: Home] [parent:: a]'],
        ["selection dropped on a day", (h) => h.store.batchRescheduleIntoDay([id(h, "a"), id(h, "b")], "2026-12-12", [], null), "Rescheduled 2 tasks to 2026-12-12", "reschedule 2 tasks", 'reschedule 2 tasks [to:: 2026-12-12]\n  - "a" [list:: Home] [from:: 2026-12-10] [postponed:: 0 → 2]\n  - "b" [list:: Home] [from:: none]'],
        ["selection dropped on an hour", (h) => h.store.dropInTimeline([id(h, "a"), id(h, "b")], "2026-12-12", 9), "Rescheduled 2 tasks to 2026-12-12", "reschedule 2 tasks", '  - "a" [list:: Home] [from:: 2026-12-10] [postponed:: 0 → 2]'],
      ];
      it.each(cases)("%s", async (_, run, sentence, undone, line) => {
        const h = await setup({
          files: {
            Home: "- [ ] a 📅 2026-12-10\n- [ ] b\n- [ ] full [blockedBy::[[Work#^w1]]] [waiting::Bob] [since::2026-12-01] [link::[[Note]]]\n  - [ ] [[Sub]]\n  - [ ] s2",
            Work: "- [ ] w ^w1",
            "Projects/Goals/Ship.md": "",
          },
          settings: LIST,
        });
        const before = h.file("Home");
        await run(h);
        await flush(h);
        await openActivity(h);
        expect(entryTexts(h).map((t) => t.slice(6))).toEqual([sentence]);
        expect(log(h)).toContain(line);
        await h.store.undo();
        await flush(h);
        expect(h.file("Home")).toBe(before);
        expect(entryTexts(h).map((t) => t.slice(6))).toEqual([`Undone: ${undone}`, sentence]);
      });
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Run of keyboard moves]]
    it("logs a run of keyboard moves without repeating the same entry", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c", Work: "" }, settings: LIST });
      const a = id(h, "a");
      const move = (list: string, after?: string) => h.store.groupUndo("run", () => h.store.moveBlock([a], list, { after }));
      await move("Home", id(h, "b"));
      await move("Home", id(h, "c"));
      await move("Work");
      await flush(h);
      await h.store.undo();
      await flush(h);
      await openActivity(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
      expect(entryTexts(h).map((t) => t.slice(6))).toEqual(['Undone: reorder "a"', 'Moved "a" to Work', 'Reordered "a"']);
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Logging is off]]
    it("logs nothing with Keep activity log off", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...LIST, keepActivityLog: "off" } });
      await complete(h, "a");
      expect(log(h)).toBe("");
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Log cannot be written]]
    it("completes the task even if the log cannot be written", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      h.vault.unwritable.add(DEFAULT_LOG);
      await complete(h, "a");
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
      expect(h.notices).toContain("The activity log could not be written");
    });
  });

  describe("activity log file", () => {
    // @tg: verifies:: [[openspec:activity-log#Activity log file#Default location]]
    it("writes to activity-log.md in the plugin's folder", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      await complete(h, "a");
      expect(h.vault.hiddenText(DEFAULT_LOG)).toContain('complete "a"');
    });

    // @tg: verifies:: [[openspec:activity-log#Activity log file#Line of a rescheduled task]]
    it("writes the line of a rescheduled task with its dates and postponed counts", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice 📅 2026-12-18" }, settings: LIST, now: "2026-12-20T14:02" });
      await h.store.postpone(id(h, "Send invoice"), "2026-12-21");
      await flush(h);
      expect(log(h)).toBe(
        '# Activity log\n\n## 2026-12-20\n\n- 14:02 reschedule "Send invoice" [list:: Work] [from:: 2026-12-18] [to:: 2026-12-21] [postponed:: 0 → 3]\n'
      );
    });

    // @tg: verifies:: [[openspec:activity-log#Activity log file#Lines of a batch action]]
    it("writes a batch move as an entry with nested task lines", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "" }, settings: LIST, now: "2026-12-05T09:15" });
      await batch(h, ["a", "b"], () => h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Work"));
      expect(log(h)).toContain('- 09:15 move 2 tasks [to:: Work]\n  - "a" [from:: Home]\n  - "b" [from:: Home]\n');
    });

    // @tg: verifies:: [[openspec:activity-log#Activity log file#Same file in another language]]
    it("writes the same words in a Chinese interface and shows them in English on another device", async () => {
      const zh = await setup({ files: { Home: "- [ ] a" }, settings: LIST, lang: "zh" });
      await zh.store.toggle(id(zh, "a"));
      await flush(zh);
      const written = log(zh);
      expect(written).toMatch(/- \d\d:\d\d complete "a" \[list:: Home\]/);
      const en = await withLog({}, written);
      await openActivity(en);
      expect(entryTexts(en).map((t) => t.slice(6))).toEqual(['Completed "a"']);
    });

    // @tg: verifies:: [[openspec:activity-log#Activity log file#Other text is kept]]
    it("keeps a paragraph under a day and does not show it", async () => {
      const h = await withLog(
        { files: { Home: "- [ ] a" }, settings: LIST },
        '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n\nMy own note.\n'
      );
      await complete(h, "a");
      expect(log(h)).toContain("My own note.");
      await openActivity(h);
      expect(text(h.board)).not.toContain("My own note.");
      expect(entries(h)).toHaveLength(2);
    });
  });

  describe("log retention", () => {
    // @tg: verifies:: [[openspec:activity-log#Log retention#Old day expires]]
    it("does not show the entries of a day older than 30 days", async () => {
      const h = await withLog(
        { now: "2026-12-20T10:00", settings: { keepActivityLog: "30" } },
        '# Activity log\n\n## 2026-11-19\n\n- 09:00 add "old" [list:: Home]\n\n## 2026-12-19\n\n- 09:00 add "new" [list:: Home]\n'
      );
      await openActivity(h);
      expect(entryTexts(h)).toEqual(['09:00 Added "new"']);
    });

    // @tg: verifies:: [[openspec:activity-log#Log retention#Removed with the next entry]]
    it("removes expired days with the next write", async () => {
      const h = await withLog(
        { now: "2026-12-20T10:00", files: { Home: "- [ ] a" }, settings: { ...LIST, keepActivityLog: "7" } },
        '# Activity log\n\n## 2026-12-01\n\n- 09:00 add "old" [list:: Home]\n'
      );
      await complete(h, "a");
      expect(log(h)).not.toContain("## 2026-12-01");
      expect(log(h)).toContain("## 2026-12-20");
    });

    // @tg: verifies:: [[openspec:activity-log#Log retention#Kept forever]]
    it("keeps old days with ∞", async () => {
      const h = await withLog(
        { now: "2026-12-20T10:00", settings: { keepActivityLog: "forever" } },
        '# Activity log\n\n## 2025-01-10\n\n- 09:00 add "old" [list:: Home]\n'
      );
      await openActivity(h);
      expect(h.$$(".qx-history-day").map((d) => d.dataset.day)).toEqual(["2025-01-10"]);
    });
  });

  describe("activity section", () => {
    // @tg: verifies:: [[openspec:activity-log#Activity section#Newest first]]
    it("shows days and entries newest first", async () => {
      const h = await withLog(
        {},
        '# Activity log\n\n## 2026-12-19\n\n- 09:00 complete "c" [list:: Home]\n\n## 2026-12-20\n\n- 09:00 complete "a" [list:: Home]\n- 10:00 complete "b" [list:: Home]\n'
      );
      await openActivity(h);
      expect(h.$$(".qx-history-day").map((d) => d.dataset.day)).toEqual(["2026-12-20", "2026-12-19"]);
      expect(entryTexts(h)).toEqual(['10:00 Completed "b"', '09:00 Completed "a"', '09:00 Completed "c"']);
    });

    // @tg: verifies:: [[openspec:activity-log#Activity section#Expand a batch entry]]
    it("expands a batch entry to its tasks with the list each came from", async () => {
      const tasks = Array.from({ length: 12 }, (_, i) => `  - "t${i}" [from:: ${i % 2 ? "Home" : "Inbox"}]`).join("\n");
      const h = await withLog({}, `# Activity log\n\n## 2026-12-05\n\n- 09:00 move 12 tasks [to:: Work]\n${tasks}\n`);
      await openActivity(h);
      expect(h.$$(".qx-log-task")).toHaveLength(0);
      await h.click(h.$(".qx-log-toggle")!);
      expect(h.$$(".qx-log-task")).toHaveLength(12);
      expect(text(h.$$(".qx-log-task")[0].querySelector(".qx-log-change"))).toBe("from Inbox");
      expect(text(h.$$(".qx-log-task")[1].querySelector(".qx-log-change"))).toBe("from Home");
    });

    // @tg: verifies:: [[openspec:activity-log#Activity section#Search]]
    it("finds entries by their text and by the titles of their tasks", async () => {
      const h = await withLog(
        {},
        '# Activity log\n\n## 2026-12-05\n\n- 08:00 add "Buy milk" [list:: Home]\n- 09:00 complete "Send invoice" [list:: Work]\n- 10:00 delete 2 tasks\n  - "Invoice Kim" [list:: Work]\n  - "x" [list:: Work]\n'
      );
      await openActivity(h);
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "invoice");
      expect(entryTexts(h)).toEqual(["10:00 Deleted 2 tasks", '09:00 Completed "Send invoice"']);
    });

    // @tg: verifies:: [[openspec:activity-log#Activity section#Empty log]]
    it("says that changes made in the plugin appear here", async () => {
      const h = await setup();
      await openActivity(h);
      expect(text(h.$(".qx-empty"))).toBe("Changes made in the plugin appear here.");
    });

    // @tg: verifies:: [[openspec:activity-log#Activity section#Entry logged by another device]]
    it("lists an entry a sync tool added while another section was shown", async () => {
      const h = await setup({ settings: { activityLogFile: "Projects/Log.md" }, files: { "Projects/Log.md": "# Activity log\n" } });
      h.vault.setSilently("Projects/Log.md", '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "synced" [list:: Home]\n');
      await openActivity(h);
      expect(entryTexts(h)).toEqual(['09:00 Added "synced"']);
    });
  });

  describe("views of Activity", () => {
    const LOG = '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n';
    const DELETED = deletedFile([["2026-12-04 10:00", "Home", ["- [ ] old"]]]);
    async function withBoth() {
      const h = await setup({ open: false, files: { Home: "- [ ] a" } });
      h.vault.seedHidden(DEFAULT_LOG, LOG);
      h.vault.seedHidden(DEFAULT_DELETED, DELETED);
      await h.openView();
      return h;
    }

    // @tg: verifies:: [[openspec:activity-log#Views of Activity#Switch to Recently deleted]]
    it("switches between the changes and Recently deleted in the header", async () => {
      const h = await withBoth();
      await openActivity(h);
      expect(historyViews(h).map(text)).toEqual(["Changes", "Recently deleted"]);
      expect(shownHistoryView(h)).toBe("Changes");
      expect(entryTexts(h)).toEqual(['09:00 Added "a"']);
      await h.click(historyViews(h)[1]);
      // Both files are read when "Activity" opens, so the rows are there at once
      expect(h.$$(".qx-deleted-row")).toHaveLength(1);
      expect(entries(h)).toHaveLength(0);
      expect(shownHistoryView(h)).toBe("Recently deleted");
      expect(text(h.$(".qx-title"))).toBe("Activity");
      expect(activityButton(h).classList).toContain("is-active");
      await h.click(historyViews(h)[0]);
      expect(shownHistoryView(h)).toBe("Changes");
      expect(entries(h)).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:activity-log#Views of Activity#Tooltips of the switch]]
    it("says in the tooltips what each view shows, with the current retention period", async () => {
      const h = await withBoth();
      await openActivity(h);
      const tips = () => historyViews(h).map((b) => b.getAttribute("aria-label"));
      const other = 'You can restore them. Change the period with "Keep deleted tasks" in the settings.';
      expect(tips()).toEqual(["Show all changes to your tasks and lists. Many of them can be reverted.", `Show tasks deleted within the last 30 days. ${other}`]);
      const keep = async (value: "7" | "forever" | "off") => {
        h.plugin.settings.keepDeletedTasks = value;
        // As the settings tab does after a change of this setting
        h.plugin.store.trigger("update");
        await flush(h);
        return tips()[1];
      };
      expect(await keep("7")).toBe(`Show tasks deleted within the last 7 days. ${other}`);
      expect(await keep("forever")).toContain("Show all deleted tasks.");
      expect(await keep("off")).toContain("Tasks you delete now are not kept");
    });

    // @tg: verifies:: [[openspec:activity-log#Views of Activity#Opens with the changes]]
    it("shows the changes again when Activity is opened from the sidebar", async () => {
      const h = await withBoth();
      await openSection(h, "Recently deleted");
      await h.click(h.railItem("All"));
      expect(historyViews(h)).toEqual([]);
      await openActivity(h);
      expect(shownHistoryView(h)).toBe("Changes");
      await h.click(historyViews(h)[1]);
      await h.click(activityButton(h));
      expect(shownHistoryView(h)).toBe("Changes");
    });

    // @tg: verifies:: [[openspec:activity-log#Views of Activity#Search per view]]
    it("starts the other view without the search", async () => {
      const h = await withBoth();
      await openActivity(h);
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "nothing");
      await h.click(historyViews(h)[1]);
      expect((h.$(".qx-header .qx-search") as HTMLInputElement).value).toBe("");
      expect(h.$$(".qx-deleted-row")).toHaveLength(1);
    });
  });

  describe("opening a task from the log", () => {
    // @tg: verifies:: [[openspec:activity-log#Opening a task from the log#Open a task]]
    it("opens the task in the detail drawer", async () => {
      const h = await withLog(
        { files: { Work: "- [ ] Send invoice 📅 2026-12-21" }, settings: { autoPostpone: false } },
        '# Activity log\n\n## 2026-12-05\n\n- 09:00 reschedule "Send invoice" [list:: Work] [from:: 2026-12-18] [to:: 2026-12-21] [postponed:: 0 → 3]\n'
      );
      await openActivity(h);
      await h.click(entry(h, 'Rescheduled "Send invoice"').querySelector(".qx-log-open")!);
      expect(h.detail).not.toBeNull();
      expect((h.detail!.querySelector("[data-focus-key=title]") as HTMLInputElement | HTMLTextAreaElement)?.value ?? text(h.detail)).toContain("Send invoice");
    });

    // @tg: verifies:: [[openspec:activity-log#Opening a task from the log#Task renamed since]]
    it("says that a renamed task was not found", async () => {
      const h = await withLog({ files: { Home: "- [x] b ✅ 2026-12-05" } }, '# Activity log\n\n## 2026-12-05\n\n- 09:00 complete "a" [list:: Home] [from:: open] [to:: done]\n');
      await openActivity(h);
      await h.click(entry(h, 'Completed "a"').querySelector(".qx-log-open")!);
      expect(h.detail).toBeNull();
      expect(h.notices.at(-1)).toBe('Task not found: "a"');
    });

    // @tg: verifies:: [[openspec:activity-log#Opening a task from the log#Deleted task]]
    it("shows Recently deleted for a deleted task", async () => {
      const h = await withLog({}, '# Activity log\n\n## 2026-12-05\n\n- 09:00 delete "a" [list:: Home]\n');
      await openActivity(h);
      await h.click(entry(h, 'Deleted "a"').querySelector(".qx-log-open")!);
      expect(shownHistoryView(h)).toBe("Recently deleted");
    });
  });

  describe("lists renamed since", () => {
    const revert = async (h: Harness, sentence: string, nth = 0) => {
      const hits = entries(h).filter((e) => text(e.querySelector(".qx-log-text")) === sentence);
      await h.click(h.byText("button", "Revert", hits[nth]));
      await flush(h);
    };
    const NOW = "2026-12-10T10:00";

    // @tg: verifies:: [[openspec:activity-log#Lists renamed since#Revert after the list was renamed]]
    it("reverts in the list renamed twice, also after a restart, and keeps the old name in the entry", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-18" }, settings: LIST, now: NOW });
      await h.store.postpone(id(h, "a"), "2026-12-21");
      await h.store.renameList("Work", "Job");
      await h.store.renameList("Job", "Office");
      await flush(h);
      await h.restart();
      await openActivity(h);
      expect(text(entry(h, 'Rescheduled "a"').querySelector(".qx-history-list"))).toBe("Work");
      await revert(h, 'Rescheduled "a"');
      expect(h.lines("Office")).toEqual(["- [ ] a 📅 2026-12-18"]);
      expect(h.notices.at(-1)).toBe("Reverted 1 task");
      expect(log(h)).toContain('reschedule "a" [list:: Work]');
    });

    // @tg: verifies:: [[openspec:activity-log#Lists renamed since#Revert a move between renamed lists]]
    it("follows both lists of a move", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "" }, settings: LIST, now: NOW });
      await h.store.moveTask(id(h, "a"), "Work");
      await h.store.renameList("Home", "Family");
      await h.store.renameList("Work", "Job");
      await flush(h);
      await openActivity(h);
      await revert(h, 'Moved "a" to Work');
      expect(h.lines("Family")).toEqual(["- [ ] a"]);
      expect(h.lines("Job")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:activity-log#Lists renamed since#Old name used again]]
    it("tells the renamed list from a new one with its old name", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: LIST, now: NOW });
      await h.store.toggle(id(h, "a"));
      await h.store.renameList("Work", "Job");
      await h.store.addList("Work");
      await h.store.addTask("Work", "a");
      await h.advance(60_000);
      await h.store.toggle(h.store.list("Work")!.tasks[0].id);
      await flush(h);
      await openActivity(h);
      // Newest first
      await revert(h, 'Completed "a"', 1);
      expect(h.lines("Job")).toEqual(["- [ ] a"]);
      expect(h.lines("Work")[0]).toMatch(/^- \[x\] a/);
      await revert(h, 'Completed "a"', 0);
      expect(h.lines("Work")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:activity-log#Lists renamed since#Renamed list deleted]]
    it("changes nothing when the renamed list was deleted", async () => {
      const h = await setup({ files: { Work: "- [ ] a", Home: "- [x] b" }, settings: LIST, now: NOW });
      await h.store.toggle(id(h, "a"));
      await h.store.renameList("Work", "Job");
      await h.store.deleteList("Job");
      await flush(h);
      await openActivity(h);
      await revert(h, 'Completed "a"');
      expect(h.notices.at(-1)).toBe("Nothing reverted: 1 task not found or changed since");
      expect(h.file("Job")).toBeUndefined();
      expect(h.file("Work")).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:activity-log#Lists renamed since]]
    it("follows a list that an undone deletion brought back under another name", async () => {
      const h = await setup({ files: { Work: "- [ ] a", Home: "" }, settings: LIST, now: NOW });
      await h.store.toggle(id(h, "a"));
      await h.store.deleteList("Work");
      await h.store.addList("Work");
      await h.store.undo();
      await flush(h);
      await openActivity(h);
      await revert(h, 'Completed "a"');
      expect(h.lines("Work 2")).toEqual(["- [ ] a"]);
    });
  });

  describe("reverting a logged change", () => {
    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Revert a reschedule after a restart]]
    it("sets the date and postponed count back after a restart", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice 📅 2026-12-18 [postponed::2]" }, settings: LIST, now: "2026-12-17T10:00" });
      await h.store.postpone(id(h, "Send invoice"), "2026-12-21");
      await flush(h);
      expect(h.lines("Work")).toEqual(["- [ ] Send invoice 📅 2026-12-21 [postponed::5]"]);
      await h.restart();
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, 'Rescheduled "Send invoice"')));
      await flush(h);
      expect(h.lines("Work")).toEqual(["- [ ] Send invoice 📅 2026-12-18 [postponed::2]"]);
      expect(h.notices.at(-1)).toBe("Reverted 1 task");
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Revert a batch move]]
    it("moves each task back to the list it came from", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Inbox: "- [ ] c", Work: "- [ ] w" }, settings: LIST });
      await batch(h, ["a", "c"], () => h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Work"));
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] a", "- [ ] c"]);
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, "Moved 2 tasks to Work")));
      await flush(h);
      expect(h.lines("Work")).toEqual(["- [ ] w"]);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a"]);
      expect(h.lines("Inbox")).toEqual(["- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Task changed since]]
    it("leaves a task that was changed since and says so", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18" }, settings: LIST, now: "2026-12-10T10:00" });
      await h.store.postpone(id(h, "a"), "2026-12-21");
      await h.store.postpone(id(h, "a"), "2026-12-24");
      await flush(h);
      await openActivity(h);
      const first = entries(h).at(-1)!;
      await h.click(h.byText("button", "Revert", first));
      await flush(h);
      expect(h.lines("Home")[0]).toContain("📅 2026-12-24");
      expect(h.notices.at(-1)).toBe("Nothing reverted: 1 task not found or changed since");
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Some tasks of a batch are gone]]
    it("reverts the tasks that are left and counts the rest", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05\n- [ ] d 📅 2026-12-05" }, settings: LIST });
      await h.store.batchPostpone(["a", "b", "c", "d"].map((t) => id(h, t)), "2026-12-06");
      await h.store.remove(id(h, "d"));
      await flush(h);
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, "Rescheduled 4 tasks to 2026-12-06")));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05", "- [ ] c 📅 2026-12-05"]);
      expect(h.notices.at(-1)).toBe("Reverted 3 tasks, 1 not found or changed since");
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Revert a multi-day task]]
    it("sets the start date back with the date of a task dragged in the timeline", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🛫 2026-12-10 📅 2026-12-12" }, settings: LIST });
      await h.store.dropInTimeline(id(h, "a"), "2026-12-22", null);
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-20 📅 2026-12-22 [postponed::10]"]);
      await flush(h);
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, 'Rescheduled "a"')));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-10 📅 2026-12-12"]);
      expect(h.notices).toContain("Reverted 1 task");
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#One of two tasks is gone]]
    it("uses the singular for one reverted task", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "" }, settings: LIST });
      await h.store.batchMoveTo([id(h, "a"), id(h, "b")], "Work", null);
      await h.store.remove(id(h, "b"));
      await flush(h);
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, "Moved 2 tasks to Work")));
      await flush(h);
      expect(h.notices).toContain("Reverted 1 task, 1 not found or changed since");
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Revert a completion]]
    it("reopens a completed task without a completion date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      await complete(h, "a");
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, 'Completed "a"')));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Completed repeating task]]
    it("offers no Revert for a repeating task that got its next occurrence", async () => {
      const h = await setup({ files: { Home: "- [ ] r 📅 2026-12-05 🔁 every day" }, settings: LIST });
      await h.store.toggle(id(h, "r"));
      await flush(h);
      await openActivity(h);
      expect(h.queryByText("button", "Revert", entry(h, 'Completed "r"'))).toBeNull();
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Revert is undoable and logged]]
    it("logs the revert and makes it undoable", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18" }, settings: LIST, now: "2026-12-10T10:00" });
      await h.store.postpone(id(h, "a"), "2026-12-21");
      await flush(h);
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, 'Rescheduled "a"')));
      await flush(h);
      expect(entryTexts(h)[0].slice(6)).toBe('Reverted: reschedule "a"');
      expect(h.$(".qx-header .qx-undo-btn")).not.toBeNull();
      await h.click(h.$(".qx-header .qx-undo-btn")!);
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21 [postponed::3]"]);
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting a logged change#Entries without Revert]]
    it("offers no Revert for additions, edits, deletions and deleted lists", async () => {
      const h = await withLog(
        {},
        '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n- 09:01 edit "a" [list:: Home]\n- 09:02 delete "a" [list:: Home]\n- 09:03 delete-list "Old" [tasks:: 3]\n'
      );
      await openActivity(h);
      expect(entryTexts(h).map((t) => t.slice(6))).toEqual(['Deleted list "Old" (3 tasks)', 'Deleted "a"', 'Edited "a"', 'Added "a"']);
      expect(h.$$(".qx-revert-btn")).toHaveLength(0);
    });
  });

  describe("reverting automatic postponing", () => {
    const FOUR = { Home: ["a", "b", "c", "d"].map((t) => `- [ ] ${t} 📅 2026-12-18`).join("\n") };

    // @tg: verifies:: [[openspec:activity-log#Reverting automatic postponing#Confirm]]
    it("turns the setting off and sets the old dates and counts back after confirming", async () => {
      const h = await setup({ files: FOUR, settings: { defaultSection: "list" }, now: "2026-12-20T09:00" });
      await flush(h);
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-20 [postponed::2]");
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, "Auto-postponed 4 tasks to today")));
      expect(text(h.modal.contentEl)).toContain("Move overdue tasks to today");
      await h.click(h.button("Turn off and revert", h.modal.contentEl));
      await flush(h);
      expect(h.settings.autoPostpone).toBe(false);
      expect(h.saved.autoPostpone).toBe(false);
      expect(h.lines("Home")).toEqual(["a", "b", "c", "d"].map((t) => `- [ ] ${t} 📅 2026-12-18`));
      await h.closeView();
      await h.openView();
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-18");
    });

    // @tg: verifies:: [[openspec:activity-log#Reverting automatic postponing#Cancel]]
    it("changes nothing after cancelling", async () => {
      const h = await setup({ files: FOUR, settings: { defaultSection: "list" }, now: "2026-12-20T09:00" });
      await flush(h);
      const before = h.file("Home");
      await openActivity(h);
      await h.click(h.byText("button", "Revert", entry(h, "Auto-postponed 4 tasks to today")));
      await h.click(h.button("Cancel", h.modal.contentEl));
      await flush(h);
      expect(h.settings.autoPostpone).toBe(true);
      expect(h.file("Home")).toBe(before);
    });
  });

  describe("clearing the log", () => {
    // @tg: verifies:: [[openspec:activity-log#Clearing the log#Clear]]
    it("removes every entry after confirming", async () => {
      const h = await withLog({}, '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n');
      await openActivity(h);
      await h.click(h.button("Clear log", h.header));
      await h.click(h.button("Clear log", h.modal.contentEl));
      await flush(h);
      expect(entries(h)).toHaveLength(0);
      expect(log(h)).not.toMatch(/^- /m);
      expect(h.queryByText(".qx-header button", "Clear log")).toBeNull();
    });

    // @tg: verifies:: [[openspec:activity-log#Clearing the log#Cancel]]
    it("keeps the entries after cancelling", async () => {
      const h = await withLog({}, '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n');
      await openActivity(h);
      await h.click(h.button("Clear log", h.header));
      await h.click(h.button("Cancel", h.modal.contentEl));
      await flush(h);
      expect(entries(h)).toHaveLength(1);
    });
  });
});
