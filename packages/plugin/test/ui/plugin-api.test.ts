// @vitest-environment jsdom
// UI tests for openspec/specs/plugin-api/spec.md: the API object that other plugins and scripts reach through
// `app.plugins.plugins["quiet-tasks"].api`, against the real plugin, store and view in the fake Obsidian
import { describe, expect, it, vi } from "vitest";
import QxPlugin from "#obsidian-plugin/main";
import type { QuietTasks } from "#obsidian-plugin/plugin-api/api";
import { GOALS, setup, settle, TASKS, type Harness, type SetupOptions } from "./harness";
import { line } from "./helpers";

async function start(opts: SetupOptions = {}): Promise<{ h: Harness; api: QuietTasks.Api }> {
  const h = await setup({ settings: { defaultSection: "all" }, ...opts });
  return { h, api: h.plugin.api };
}

/** The error code a rejected promise carries */
async function codeOf(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(Error);
    return (e as { code: string }).code;
  }
  throw new Error("The promise was not rejected");
}

const titles = (ts: QuietTasks.Task[]) => ts.map((t) => t.title);

describe("plugin API", () => {
  describe("API object", () => {
    // @tg: verifies:: [[openspec:plugin-api#API object#Reach the API]]
    // @tg: verifies:: [[openspec:plugin-api#Version 2#Version]]
    it("is on the plugin instance with version 2", async () => {
      const { h } = await start();
      expect(h.plugin.api.version).toBe(2);
    });

    // @tg: verifies:: [[openspec:plugin-api#API object#Ready before the view was opened]]
    it("reads the lists on ready() without the view", async () => {
      const { h, api } = await start({ open: false, files: { Inbox: "", Work: "" } });
      await api.ready();
      expect(await api.lists()).toEqual(["Inbox", "Work"]);
      expect(h.leaf).toBeNull();
    });

    // @tg: verifies:: [[openspec:plugin-api#API object#Lists in sidebar order]]
    it("lists the lists in the sidebar's order", async () => {
      const { api } = await start({ files: { Inbox: "", Work: "" }, settings: { listOrder: ["Work", "Inbox"] } });
      expect(await api.lists()).toEqual(["Work", "Inbox"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#API object#Query without ready]]
    it("reads the lists for a query without ready()", async () => {
      const { api } = await start({ open: false, files: { Inbox: "- [ ] Call Anna" } });
      expect(titles(await api.tasks())).toEqual(["Call Anna"]);
    });
  });

  describe("task objects", () => {
    // @tg: verifies:: [[openspec:plugin-api#Task objects#Fields of a task]]
    it("has the documented fields", async () => {
      const { api } = await start({ files: { Work: "- [ ] Call Anna #phone ⏫ 📅 2026-12-07 ⏰ 15:00" } });
      const [t] = await api.tasks();
      expect(t).toMatchObject({
        list: "Work",
        path: `${TASKS}/Work.md`,
        title: "Call Anna",
        status: "open",
        date: "2026-12-07",
        time: "15:00",
        important: true,
        urgent: false,
        tags: ["phone"],
        blockId: null,
        parent: null,
        subtasks: [],
      });
    });

    // @tg: verifies:: [[openspec:plugin-api#Task objects#Deadline, times and links of a task]]
    it("has the deadline, times, goals, blockers, people and links", async () => {
      const { api } = await start({
        files: {
          [`${GOALS}/Ship v2.md`]: "",
          Work: "- [ ] Draft ^d1\n- [ ] Review 🗓️ 2026-12-20 [goal::[[Ship v2]]] [blockedBy::[[Work#^d1]]] [waiting::[[Alice]], Bob] [since::2026-12-03] [estimate::1h30m] [spent::20m] [link::[[Plan]]]",
        },
      });
      expect(await api.get("Work#Review")).toMatchObject({
        title: "Review", deadline: "2026-12-20", estimate: 90, spent: 20, goals: ["Ship v2"], blockedBy: ["Work#^d1"],
        waitingFor: ["[[Alice]]", "Bob"], waitingSince: "2026-12-03", links: ["[[Plan]]"],
      });
      expect(await api.get("Work#Draft")).toMatchObject({ deadline: null, estimate: 0, spent: 0, goals: [], blockedBy: [], waitingFor: [], waitingSince: null, links: [] });
    });

    // @tg: verifies:: [[openspec:plugin-api#Task objects#Status words]]
    it("names the status by its ID and its type", async () => {
      const { api } = await start({ files: { Home: "- [x] A ✅ 2026-12-05\n- [-] B\n- [/] C\n- [!] D" } });
      const [a, b, c, d] = await api.tasks({ status: "any" });
      expect(a).toMatchObject({ title: "A", status: "completed", statusType: "completed", completedAt: "2026-12-05" });
      expect(b).toMatchObject({ title: "B", status: "failed", statusType: "failed" });
      expect(c).toMatchObject({ title: "C", status: "in-progress", statusType: "in-progress" });
      expect(d).toMatchObject({ title: "D", status: "unknown", statusType: "unknown" });
    });

    // @tg: verifies:: [[openspec:plugin-api#Task objects#Subtasks nested]]
    it("nests subtasks with their parent's id", async () => {
      const { api } = await start({ files: { Home: "- [ ] Trip\n  - [ ] Book flight\n  - [ ] Book hotel" } });
      const trip = (await api.get("Home#Trip"))!;
      expect(titles(trip.subtasks)).toEqual(["Book flight", "Book hotel"]);
      expect(trip.subtasks.map((s) => s.parent)).toEqual([trip.id, trip.id]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Task objects#A copy]]
    it("returns copies that neither follow nor change the task", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const t = (await api.get("Work#Pay rent"))!;
      await h.click(h.$(".qx-circle", h.row("Pay rent"))!);
      expect(h.lines("Work")[0]).toBe("- [x] Pay rent ✅ 2026-12-05");
      expect(t.status).toBe("open");
      t.title = "x";
      await settle();
      expect(h.lines("Work")[0]).toBe("- [x] Pay rent ✅ 2026-12-05");
      expect(h.store.lists[0].tasks[0].title).toBe("Pay rent");
    });
  });

  describe("task references", () => {
    // @tg: verifies:: [[openspec:plugin-api#Task references#Ref with a block id]]
    it("refers to a task by block id across a rename and a restart", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Review the plan ^review" } });
      expect((await api.get("Work#Review the plan"))!.ref).toBe("Work#^review");
      await h.dblclick(h.$(".qx-title-text", h.row("Review the plan"))!);
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "Review the Q1 plan";
      await h.press("Enter", {}, input);
      await h.restart();
      expect((await h.plugin.api.get("Work#^review"))!.title).toBe("Review the Q1 plan");
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Ref by title]]
    it("refers to a task by list and title", async () => {
      const { api } = await start({ files: { Work: "- [ ] Call Anna" } });
      const [t] = await api.tasks();
      expect(t.ref).toBe("Work#Call Anna");
      expect((await api.get("Work#Call Anna"))!.id).toBe(t.id);
      expect((await api.get({ list: "Work", title: "Call Anna" }))!.id).toBe(t.id);
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Title ref breaks on rename]]
    it("loses a title reference when the task is renamed", async () => {
      const { api } = await start({ files: { Work: "- [ ] Call Anna" } });
      await api.update("Work#Call Anna", { title: "Call Anna back" });
      expect(await api.get("Work#Call Anna")).toBeNull();
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Open task preferred]]
    it("prefers the one open task of several with the title", async () => {
      const { h, api } = await start({ files: { Home: "- [x] Water plants ✅ 2026-12-04\n- [ ] Water plants" } });
      await api.complete("Home#Water plants");
      expect(h.lines("Home")).toEqual(["- [x] Water plants ✅ 2026-12-04", "- [x] Water plants ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Ambiguous reference]]
    it("refuses to change an ambiguous reference, and get() returns the first match", async () => {
      const { h, api } = await start({ files: { Home: "- [ ] Call 📅 2026-12-06\n- [ ] Call 📅 2026-12-07" } });
      expect(await codeOf(api.remove("Home#Call"))).toBe("ambiguous");
      expect(h.lines("Home")).toHaveLength(2);
      expect((await api.get("Home#Call"))!.date).toBe("2026-12-06");
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Subtask by title]]
    it("finds subtasks by title", async () => {
      const { api } = await start({ files: { Home: "- [ ] Trip\n  - [ ] Book flight" } });
      const trip = (await api.get("Home#Trip"))!;
      expect(await api.get("Home#Book flight")).toMatchObject({ title: "Book flight", parent: trip.id });
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Id after a change]]
    it("finds a task by its id while nothing changed", async () => {
      const { api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const { id } = (await api.get("Work#Pay rent"))!;
      expect((await api.get(id))!.title).toBe("Pay rent");
    });

    // @tg: verifies:: [[openspec:plugin-api#Task references#Task object as reference]]
    it("accepts a task object as reference", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const t = (await api.get("Work#Pay rent"))!;
      await api.complete(t);
      expect(h.lines("Work")).toEqual(["- [x] Pay rent ✅ 2026-12-05"]);
    });
  });

  describe("adding tasks", () => {
    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Add from text]]
    it("adds a task from quick-add text", async () => {
      const { h, api } = await start({ files: { Inbox: "", Work: "- [ ] First" } });
      const t = await api.addTask("Call Anna #phone", { list: "Work" });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] First", "- [ ] Call Anna #phone"]);
      expect(t).toMatchObject({ list: "Work", title: "Call Anna", tags: ["phone"] });
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Defaults and parsed values]]
    it("uses the defaults where the text gives nothing and combines tags", async () => {
      const { api } = await start({ files: { Work: "" } });
      const t = await api.addTask("Call Anna #phone", { list: "Work", defaults: { date: "2026-12-06", tags: ["calls"], important: true } });
      expect(t).toMatchObject({ date: "2026-12-06", important: true });
      expect([...t.tags].sort()).toEqual(["calls", "phone"]);
      const parsed = await api.addTask("Call Ben tomorrow", { list: "Work", defaults: { date: "2026-12-10" } });
      expect(parsed.date).toBe("2026-12-06");
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Add from fields]]
    it("adds a task from fields, taking the title literally", async () => {
      const { api } = await start({ files: { Inbox: "" } });
      const t = await api.addTask({ title: "Buy milk #1", list: "Inbox", date: "2026-12-06", time: "09:30", urgent: true, tags: ["shop"], note: "2 litres", subtasks: ["Check the fridge"] });
      expect(t).toMatchObject({ title: "Buy milk #1", date: "2026-12-06", time: "09:30", urgent: true, tags: ["shop"], note: "2 litres" });
      expect(t.subtasks).toHaveLength(1);
      expect(t.subtasks[0]).toMatchObject({ title: "Check the fridge", status: "open" });
      expect((await api.get(t.ref))!.title).toBe("Buy milk #1");
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Subtask of a task]]
    it("adds a subtask to a task", async () => {
      const { h, api } = await start({ files: { Home: "- [ ] Trip\n  - [ ] Pack" } });
      const t = await api.addTask("Book flight", { parent: "Home#Trip" });
      expect(t.list).toBe("Home");
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] Trip", "  - [ ] Pack", "  - [ ] Book flight"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Default list]]
    it("adds to the list for tasks from outside, whatever list the user added to last", async () => {
      const { h, api } = await start({ files: { Inbox: "", Work: "" }, settings: { listOrder: ["Inbox", "Work"], defaultSection: "all" } });
      expect((await api.addTask("First")).list).toBe("Inbox");
      // The user adds a task to Work in the view
      await h.click(h.$(".qx-header-add")!);
      const m = h.modal.contentEl;
      await h.change(m.querySelector(".qx-field-list") as HTMLInputElement, "Work");
      await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, "Report");
      await h.click(h.button("Create task", m));
      expect(h.lines("Work")).toEqual(["- [ ] Report"]);
      expect((await api.addTask("Call Anna")).list).toBe("Inbox");
      expect(h.store.lastAddList).toBe("Work");
    });

    // @tg: verifies:: [[openspec:task-lists#Default list for incoming tasks#Two tasks at once]]
    it("creates the list for tasks from outside once for two tasks at the same time", async () => {
      const { h, api } = await start({ files: { Work: "" } });
      const added = await Promise.all([api.addTask("a"), api.addTask("b")]);
      expect(added.map((t) => t.list)).toEqual(["Inbox", "Inbox"]);
      await settle();
      expect(h.lines("Inbox").sort()).toEqual(["- [ ] a", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Invalid task creates no list]]
    it("creates no list for an invalid task", async () => {
      const { h, api } = await start({ files: { Work: "" }, settings: { incomingTaskList: "Errands" } });
      expect(await codeOf(api.addTask({ title: "Call Anna", goals: ["No such goal"] }))).not.toBeUndefined();
      expect(h.file("Errands")).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Unknown list]]
    it("rejects an unknown list without creating a file", async () => {
      const { h, api } = await start({ files: { Inbox: "", Work: "" } });
      const files = h.vault.getFiles().length;
      expect(await codeOf(api.addTask("Call Anna", { list: "Wrok" }))).toBe("unknown-list");
      await settle();
      expect(h.vault.getFiles()).toHaveLength(files);
      expect(h.file("Wrok")).toBeUndefined();
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Add with deadline, times and links]]
    it("adds a task with a deadline, times, goals, blockers, people and links in one undo step", async () => {
      const { h, api } = await start({ files: { [`${GOALS}/Ship v2.md`]: "", Home: "- [ ] Draft", Work: "" } });
      const t = await api.addTask({
        title: "Review", list: "Work", deadline: "2026-12-20", estimate: "1h30m", goals: ["ship v2"], blockedBy: ["Home#Draft"], waitingFor: ["Bob"], links: ["https://example.com"],
      });
      const draft = (await api.get("Home#Draft"))!;
      expect(draft.blockId).not.toBeNull();
      expect(t).toMatchObject({
        deadline: "2026-12-20", estimate: 90, goals: ["Ship v2"], blockedBy: [draft.ref], waitingFor: ["Bob"], waitingSince: "2026-12-05", links: ["https://example.com"],
      });
      expect(h.lines("Home")).toEqual([`- [ ] Draft ^${draft.blockId}`]);
      await h.store.undo();
      expect(h.lines("Home")).toEqual(["- [ ] Draft"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script]]
    it("combines the blockers of the defaults with one typed in the text", async () => {
      const { h, api } = await start({ files: { Home: "- [ ] Draft\n- [ ] Pay", Work: "" } });
      const t = await api.addTask("Review est 2h blocked by [[Pay]]", { list: "Work", defaults: { estimate: 30, blockedBy: ["Home#Draft"] } });
      const [draft, pay] = [(await api.get("Home#Draft"))!, (await api.get("Home#Pay"))!];
      expect(t).toMatchObject({ title: "Review", estimate: 120, blockedBy: [draft.ref, pay.ref] });
      await h.store.undo();
      expect(h.lines("Home")).toEqual(["- [ ] Draft", "- [ ] Pay"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script]]
    it("takes the same fields as defaults of a text", async () => {
      const { api } = await start({ files: { Work: "" } });
      expect(await api.addTask("Review #x", { list: "Work", defaults: { deadline: "2026-12-20", estimate: 30, spent: 5 } })).toMatchObject({
        title: "Review", deadline: "2026-12-20", estimate: 30, spent: 5, tags: ["x"], waitingSince: null,
      });
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Empty title]]
    it("rejects an empty title", async () => {
      const { api } = await start({ files: { Inbox: "" } });
      expect(await codeOf(api.addTask({ title: "  " }))).toBe("invalid");
      expect(await codeOf(api.addTask(""))).toBe("invalid");
    });

    // @tg: verifies:: [[openspec:plugin-api#Adding tasks#Undo in the view]]
    it("can be undone in the view", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] First" } });
      await api.addTask("Call Anna", { list: "Work" });
      await settle();
      expect(h.titles()).toContain("Call Anna");
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Work")).toEqual(["- [ ] First"]);
      expect(h.titles()).not.toContain("Call Anna");
    });
  });

  describe("querying tasks", () => {
    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Open tasks by default]]
    it("returns open tasks unless asked for any status", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] A\n- [x] B ✅ 2026-12-04\n- [-] C ❌ 2026-12-04" } });
      expect(titles(await api.tasks())).toEqual(["A"]);
      expect(titles(await api.tasks({ status: "any" }))).toEqual(["A", "B", "C"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Today's tasks]]
    it("finds today's tasks, ranges included", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] A 📅 2026-12-05\n- [ ] B 📅 2026-12-06\n- [ ] C 🛫 2026-12-04 📅 2026-12-06" } });
      expect(titles(await api.tasks({ date: "today" }))).toEqual(["A", "C"]);
      expect(titles(await api.tasks({ date: "tomorrow" }))).toEqual(["B", "C"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Date range]]
    it("finds tasks in a date range", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] A 📅 2026-12-07\n- [ ] B 📅 2026-12-10\n- [ ] C 📅 2026-12-15" } });
      expect(titles(await api.tasks({ date: { from: "2026-12-07", to: "2026-12-13" } }))).toEqual(["A", "B"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Filters combined]]
    it("combines filters with and", async () => {
      const { api } = await start({
        files: { Work: "- [ ] A #phone ⏫\n- [ ] B #phone\n- [ ] C ⏫", Home: "- [ ] D #phone ⏫" },
        settings: { listOrder: ["Work", "Home"], defaultSection: "all" },
      });
      expect(titles(await api.tasks({ list: "Work", tag: "phone", important: true }))).toEqual(["A"]);
      expect(titles(await api.tasks({ tag: "phone", important: true }))).toEqual(["A", "D"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Tag in another case]]
    it("ignores the case of a tag", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] A #Phone\n- [ ] B #phone\n- [ ] C #phones" } });
      expect(titles(await api.tasks({ tag: "phone" }))).toEqual(["A", "B"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Unscheduled]]
    it("finds unscheduled tasks", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] A\n- [ ] B 🛫 2026-12-08\n- [ ] C 📅 2026-12-08" } });
      expect(titles(await api.tasks({ unscheduled: true }))).toEqual(["A"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Deadline-only task]]
    it("finds a task with only a deadline by its deadline, not as unscheduled", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] A 🗓️ 2026-12-05\n- [ ] B 📅 2026-12-08 🗓️ 2026-12-05\n- [ ] C 🛫 2026-12-04 🗓️ 2026-12-09\n- [ ] D" } });
      expect(titles(await api.tasks({ date: "today" }))).toEqual(["A"]);
      expect(titles(await api.tasks({ date: { from: "2026-12-07", to: "2026-12-10" } }))).toEqual(["B"]);
      expect(titles(await api.tasks({ unscheduled: true }))).toEqual(["D"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Completed today without a date]]
    it("finds a completed task without a date by its completion date", async () => {
      const { api } = await start({ files: { Inbox: "- [x] A ✅ 2026-12-05\n- [x] B ✅ 2026-12-04\n- [x] C 📅 2026-12-04 ✅ 2026-12-05" } });
      expect(titles(await api.tasks({ status: "completed", date: "today" }))).toEqual(["A"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Completed in a list]]
    it("finds the completed tasks of a list", async () => {
      const { api } = await start({ files: { Work: "- [ ] A\n- [x] B ✅ 2026-12-04", Home: "- [x] C ✅ 2026-12-04" } });
      expect(titles(await api.tasks({ list: "Work", status: "completed" }))).toEqual(["B"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Subtasks nested by default]]
    it("matches subtasks only when asked", async () => {
      const { api } = await start({ files: { Home: "- [ ] Trip\n  - [ ] Book flight #travel" } });
      expect(await api.tasks({ tag: "travel" })).toEqual([]);
      const trip = (await api.get("Home#Trip"))!;
      const found = await api.tasks({ tag: "travel", subtasks: true });
      expect(titles(found)).toEqual(["Book flight"]);
      expect(found[0].parent).toBe(trip.id);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Order]]
    it("returns tasks in sidebar order, then file order", async () => {
      const { api } = await start({ files: { Inbox: "- [ ] C", Work: "- [ ] A\n- [ ] B" }, settings: { listOrder: ["Work", "Inbox"], defaultSection: "all" } });
      expect(titles(await api.tasks())).toEqual(["A", "B", "C"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#By status type]]
    it("finds tasks by status type, and counts them all as open by default", async () => {
      const { api } = await start({ files: { Work: "- [ ] A\n- [/] B\n- [&] C\n- [x] D ✅ 2026-12-05" } });
      expect((await api.tasks({ statusType: "in-progress" })).map((t) => t.title)).toEqual(["B"]);
      expect((await api.tasks()).map((t) => t.title)).toEqual(["A", "B", "C"]);
      expect((await api.tasks({ status: "waiting" })).map((t) => t.title)).toEqual(["C"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Querying tasks#Unknown list]]
    it("rejects an unknown list", async () => {
      const { api } = await start({ files: { Inbox: "" } });
      expect(await codeOf(api.tasks({ list: "Nope" }))).toBe("unknown-list");
    });
  });

  describe("changing tasks", () => {
    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Complete]]
    it("completes a task", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const t = await api.complete("Work#Pay rent");
      expect(h.lines("Work")).toEqual(["- [x] Pay rent ✅ 2026-12-05"]);
      expect(t).toMatchObject({ status: "completed", completedAt: "2026-12-05" });
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Complete the focused task]]
    it("ends the focus session of a completed task and records its time, as one undo step", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const hit = h.store.lists[0].tasks[0];
      await h.plugin.focus.start(hit.id);
      await h.advance(18 * 60_000);
      await api.complete("Work#Pay rent");
      expect(h.plugin.focus.active).toBe(false);
      await settle();
      expect(h.lines("Work")).toEqual(["- [x] Pay rent [spent::18m] ✅ 2026-12-05"]);
      await h.store.undo();
      expect(h.lines("Work")).toEqual(["- [ ] Pay rent"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Complete a blocker]]
    it("shows the notice of a task unblocked by a completion", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment [blockedBy::[[Work#^inv1]]]" } });
      await api.complete("Work#^inv1");
      expect(h.notices).toContain("Book payment is now unblocked");
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Reopen]]
    it("reopens a completed task", async () => {
      const { h, api } = await start({ files: { Work: "- [x] Pay rent ✅ 2026-12-04" } });
      const t = await api.complete("Work#Pay rent", false);
      expect(t.status).toBe("open");
      expect(h.lines("Work")).toEqual(["- [ ] Pay rent"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Complete a repeating task]]
    it("spawns the next occurrence of a repeating task", async () => {
      const { h, api } = await start({ now: "2026-12-07T10:00", files: { Home: "- [ ] Gym 📅 2026-12-07 🔁 every week" } });
      await api.complete("Home#Gym");
      expect(h.lines("Home")).toEqual(["- [x] Gym 📅 2026-12-07 🔁 every week ✅ 2026-12-07", "- [ ] Gym 📅 2026-12-14 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Already completed]]
    it("does not write a task that is already completed", async () => {
      const { h, api } = await start({ files: { Work: "- [x] Pay rent ✅ 2026-12-04" } });
      const writes = h.vault.writes?.length;
      const before = h.store.lastUndoLabel;
      const undoable = h.store.canUndo;
      const t = await api.complete("Work#Pay rent");
      await settle();
      expect(t.status).toBe("completed");
      expect(h.vault.writes?.length).toBe(writes);
      expect(h.store.canUndo).toBe(undoable);
      expect(h.store.lastUndoLabel).toBe(before);
      expect(h.lines("Work")).toEqual(["- [x] Pay rent ✅ 2026-12-04"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Mark failed]]
    it("marks a task as failed", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call back" } });
      await api.setStatus("Work#Call back", "failed");
      expect(h.lines("Work")[0]).toMatch(/^- \[-\] Call back/);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Start a task]]
    it("sets a status by its ID", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call back" } });
      const t = await api.setStatus("Work#Call back", "in-progress");
      expect(h.lines("Work")).toEqual(["- [/] Call back"]);
      expect(t).toMatchObject({ status: "in-progress", statusType: "in-progress" });
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Unknown status ID]]
    it("rejects a status ID that no status has", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call back" } });
      expect(await codeOf(api.setStatus("Work#Call back", "done"))).toBe("invalid");
      expect(h.lines("Work")).toEqual(["- [ ] Call back"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Update fields]]
    it("changes several fields in one step, counting the postponement", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call Anna 📅 2026-12-05" } });
      const t = await api.update("Work#Call Anna", { date: "2026-12-08", time: "15:00", urgent: true, tags: ["phone"] });
      expect(t).toMatchObject({ date: "2026-12-08", time: "15:00", urgent: true, tags: ["phone"], postponed: 3 });
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Work")).toEqual(["- [ ] Call Anna 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Remove a date]]
    it("removes a date and time with null", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call Anna 📅 2026-12-08 ⏰ 15:00" } });
      const t = await api.update("Work#Call Anna", { date: null, time: null });
      expect(t).toMatchObject({ date: null, time: null });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Call Anna"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day]]
    it("treats proposed times like the view: a new date drops one, a time set keeps only the time", async () => {
      const { h, api } = await start({
        files: { Work: "- [ ] a 📅 2026-12-05 ⏰ 10:10 [proposed::yes]\n- [ ] b 📅 2026-12-05 ⏰ 11:10 [proposed::yes]" },
      });
      await api.update("Work#a", { date: "2026-12-06" });
      await api.update("Work#b", { time: "14:00" });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1]", "- [ ] b 📅 2026-12-05 ⏰ 14:00"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Move to another list]]
    it("moves a task to the end of another list", async () => {
      const { h, api } = await start({ files: { Inbox: "- [ ] Call Anna", Work: "- [ ] Report" } });
      const t = await api.update("Inbox#Call Anna", { list: "Work" });
      expect(t.ref).toBe("Work#Call Anna");
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Report", "- [ ] Call Anna"]);
      expect(h.lines("Inbox")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Invalid change]]
    it("rejects unknown fields and malformed values without changing anything", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call Anna 📅 2026-12-06" } });
      expect(await codeOf(api.update("Work#Call Anna", { date: "next week", colour: "red" } as never))).toBe("invalid");
      expect(await codeOf(api.update("Work#Call Anna", { date: "next week" }))).toBe("invalid");
      expect(await codeOf(api.update("Work#Call Anna", { time: "25:00" }))).toBe("invalid");
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Call Anna 📅 2026-12-06"]);
      expect(h.store.canUndo).toBe(false);
    });

    const review = "- [ ] Review 🗓️ 2026-12-20 [estimate::2h]";

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script#Update deadline and times]]
    it("changes the deadline and the times", async () => {
      const { h, api } = await start({ files: { Work: review } });
      expect(await api.update("Work#Review", { deadline: "2026-12-22", estimate: null, spent: 45 })).toMatchObject({ deadline: "2026-12-22", estimate: 0, spent: 45, date: null });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Review 🗓️ 2026-12-22 [spent::45m]"]);
      await h.store.undo();
      expect(h.lines("Work")).toEqual([review]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script#Update blockers]]
    it("replaces the blockers, giving a new one a block id", async () => {
      const files = { Work: "- [ ] Draft ^d1\n- [ ] Review [blockedBy::[[Work#^d1]]]", Home: "- [ ] Pay" };
      const { h, api } = await start({ files });
      const before = h.lines("Work");
      const t = await api.update("Work#Review", { blockedBy: ["Work#^d1", "Home#Pay"] });
      const id = (await api.get("Home#Pay"))!.blockId;
      expect(t.blockedBy).toEqual(["Work#^d1", `Home#^${id}`]);
      expect(h.lines("Work")[1]).toBe(`- [ ] Review [blockedBy::[[Work#^d1]], [[Home#^${id}]]]`);
      await settle();
      expect(h.lines("Home")).toEqual([`- [ ] Pay ^${id}`]);
      await h.store.undo();
      expect(h.lines("Work")).toEqual(before);
      expect(h.lines("Home")).toEqual(["- [ ] Pay"]);
      expect((await api.update("Work#Review", { blockedBy: [] })).blockedBy).toEqual([]);
      await settle();
      expect(h.lines("Work")[1]).toBe("- [ ] Review");
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script#Circular blocker]]
    it("refuses a blocker that is the task, its parent or waits for it", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Draft ^d1\n  - [ ] Outline\n- [ ] Review [blockedBy::[[Work#^d1]]]" } });
      const before = h.lines("Work");
      expect(await codeOf(api.update("Work#^d1", { blockedBy: ["Work#Review"] }))).toBe("invalid");
      expect(await codeOf(api.update("Work#^d1", { blockedBy: ["Work#^d1"] }))).toBe("invalid");
      expect(await codeOf(api.update("Work#Outline", { blockedBy: ["Work#^d1"] }))).toBe("invalid");
      expect(await codeOf(api.update("Work#Outline", { blockedBy: ["Work#Nothing"] }))).toBe("not-found");
      expect(h.lines("Work")).toEqual(before);
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script#Waiting for somebody]]
    it("sets and clears the people and the day since when", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Review" } });
      await api.update("Work#Review", { waitingFor: ["[[Alice]]"] });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Review [waiting::[[Alice]]] [since::2026-12-05]"]);
      expect(await api.update("Work#Review", { waitingSince: "2026-12-01" })).toMatchObject({ waitingFor: ["[[Alice]]"], waitingSince: "2026-12-01" });
      expect(await codeOf(api.update("Work#Review", { waitingFor: [], waitingSince: "2026-12-01" }))).toBe("invalid");
      expect(await codeOf(api.update("Work#Review", { waitingFor: ["Alice, Bob"] }))).toBe("invalid");
      await api.update("Work#Review", { waitingFor: [] });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Review"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script#Goals and links]]
    it("replaces goals and links", async () => {
      const { h, api } = await start({ files: { [`${GOALS}/Ship v2.md`]: "", [`${GOALS}/Learn piano.md`]: "", Work: "- [ ] Review [goal::[[Ship v2]]]" } });
      expect(await api.update("Work#Review", { goals: ["Learn piano"], links: ["[[Plan]]"] })).toMatchObject({ goals: ["Learn piano"], links: ["[[Plan]]"] });
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] Review [goal::[[Learn piano]]] [link::[[Plan]]]"]);
      expect(await codeOf(api.update("Work#Review", { links: ["[[A]] [[B]]"] }))).toBe("invalid");
    });

    // @tg: verifies:: [[openspec:plugin-api#Deadline, times and links from a script#Unknown goal]]
    it("refuses a goal that does not exist, but keeps one whose note is missing", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Review [goal::[[Gone]]]" } });
      expect(await codeOf(api.update("Work#Review", { goals: ["Fly"], estimate: 30 }))).toBe("invalid");
      expect(await codeOf(api.update("Work#Review", { estimate: "long" }))).toBe("invalid");
      expect(await codeOf(api.update("Work#Review", { spent: -5 }))).toBe("invalid");
      expect(h.lines("Work")).toEqual(["- [ ] Review [goal::[[Gone]]]"]);
      expect((await api.update("Work#Review", { goals: ["Gone"], estimate: 30 })).goals).toEqual(["Gone"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Remove]]
    it("removes a task with its subtasks and note, undoable in the view", async () => {
      const file = "- [ ] Trip\n  Bring the passports\n  - [ ] Book flight\n  - [ ] Book hotel\n- [ ] Gym";
      const { h, api } = await start({ files: { Home: file } });
      await api.remove("Home#Trip");
      expect(h.lines("Home")).toEqual(["- [ ] Gym"]);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.file("Home")).toBe(`# Home\n\n${file}\n`);
    });

    // @tg: verifies:: [[openspec:plugin-api#Changing tasks#Task not found]]
    it("rejects a reference to no task", async () => {
      const { api } = await start({ files: { Work: "- [ ] Pay rent" } });
      expect(await codeOf(api.complete("Work#No such task"))).toBe("not-found");
    });
  });

  describe("pinning a task", () => {
    // @tg: verifies:: [[openspec:plugin-api#Pinning a task#Pin and rename]]
    it("gives a task a block id that survives renaming", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call Anna" } });
      const { ref } = await api.pin("Work#Call Anna");
      expect(ref).toMatch(/^Work#\^qx-[a-z0-9]{6}$/);
      await h.dblclick(h.$(".qx-title-text", h.row("Call Anna"))!);
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "Call Anna back";
      await h.press("Enter", {}, input);
      expect((await api.get(ref))!.title).toBe("Call Anna back");
    });

    // @tg: verifies:: [[openspec:plugin-api#Pinning a task#Already pinned]]
    it("keeps an existing block id without writing", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Review the plan ^review" } });
      const t = await api.pin("Work#Review the plan");
      await settle();
      expect(t.ref).toBe("Work#^review");
      expect(h.store.canUndo).toBe(false);
      expect(h.lines("Work")).toEqual(["- [ ] Review the plan ^review"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Pinning a task#Pinned task moved to another list]]
    it("follows a pinned task to another list", async () => {
      const { h, api } = await start({ files: { Inbox: "- [ ] Call Anna ^qx-k3m9q2", Work: "" } });
      await h.contextmenu(line(h.row("Call Anna")));
      await h.chooseMoveToList("Work");
      expect((await api.get("Work#^qx-k3m9q2"))!.ref).toBe("Work#^qx-k3m9q2");
      expect(await api.get("Inbox#^qx-k3m9q2")).toBeNull();
    });

    // @tg: verifies:: [[openspec:plugin-api#Pinning a task#Undo a pin]]
    it("can be undone in the view", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call Anna" } });
      await api.pin("Work#Call Anna");
      await settle();
      expect(h.lines("Work")[0]).toMatch(/\^qx-/);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Work")).toEqual(["- [ ] Call Anna"]);
    });
  });

  describe("opening the view from a script", () => {
    // @tg: verifies:: [[openspec:plugin-api#Opening the view from a script#Open a section]]
    it("opens a section and makes the view the active tab", async () => {
      const { h, api } = await start({ open: false, files: { Home: "", "Notes/Note.md": "Hello" } });
      await h.app.workspace.getLeaf(true).openFile(h.vault.getAbstractFileByPath("Notes/Note.md") as never, { active: true });
      await api.open({ section: "matrix" });
      await settle();
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
      expect(h.ctx.section).toBe("matrix");
      expect(h.railItem("Matrix").classList).toContain("is-active");
      for (const section of ["waiting", "goals"] as const) {
        await api.open({ section });
        await settle();
        expect(h.ctx.section).toBe(section);
      }
    });

    // @tg: verifies:: [[openspec:plugin-api#Opening the view from a script#Open a list]]
    it("opens the section of a list", async () => {
      const { h, api } = await start({ files: { Home: "- [ ] Gym", Work: "- [ ] Report" } });
      await api.open({ list: "Work" });
      await settle();
      expect(h.ctx.section).toBe("single-list");
      expect(h.ctx.activeListName).toBe("Work");
      expect(h.titles()).toEqual(["Report"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Opening the view from a script#Open a task]]
    it("shows a completed task in the drawer while completed tasks are hidden", async () => {
      const { h, api } = await start({ files: { Home: "- [x] Pay rent ✅ 2026-12-04\n- [ ] Gym" } });
      expect(h.ctx.hideDone()).toBe(true);
      await api.open({ task: "Home#Pay rent" });
      await settle();
      expect(h.ctx.section).toBe("single-list");
      expect(h.ctx.activeListName).toBe("Home");
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("Pay rent");
    });

    // @tg: verifies:: [[openspec:task-rows#Leaving batch mode#Task opened by a script]]
    it("keeps batch mode and the selection when a script opens a task", async () => {
      const { h, api } = await start({ files: { Home: "- [ ] a\n- [ ] b" } });
      await api.open({ list: "Home" });
      await settle();
      await h.click(h.button("Batch"));
      await h.click(h.$(".qx-task-line", h.row("a"))!);
      await api.open({ task: "Home#b" });
      await settle();
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("b");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.$$(".qx-task.is-selected")).toEqual([h.row("a")]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Opening the view from a script#Open a subtask]]
    it("expands the parent of a subtask and shows the subtask in the drawer", async () => {
      const { h, api } = await start({ files: { Home: "- [ ] Trip\n  - [ ] Book flight" } });
      await api.open({ task: "Home#Book flight" });
      await settle();
      expect(h.titles()).toEqual(["Trip", "Book flight"]);
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("Book flight");
    });

    // @tg: verifies:: [[openspec:plugin-api#Opening the view from a script#Unknown section]]
    it("rejects an unknown section without changing the view", async () => {
      const { h, api } = await start({ files: { Home: "" } });
      expect(await codeOf(api.open({ section: "quadrant" }))).toBe("invalid");
      expect(h.ctx.section).toBe("all");
      expect(await codeOf(api.open({ list: "Nope" }))).toBe("unknown-list");
      expect(await codeOf(api.open({ task: "Home#Nope" }))).toBe("not-found");
    });
  });

  describe("change event", () => {
    // @tg: verifies:: [[openspec:plugin-api#Change event#Change in the view]]
    it("is called once after a change in the view", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const cb = vi.fn();
      api.on("change", cb);
      await h.click(h.$(".qx-circle", h.row("Pay rent"))!);
      await h.advance(1000);
      expect(cb).toHaveBeenCalledTimes(1);
      expect(cb).toHaveBeenCalledWith();
      expect((await api.get("Work#Pay rent"))!.status).toBe("completed");
    });

    // @tg: verifies:: [[openspec:plugin-api#Change event#Change outside the plugin]]
    it("is called after a change outside the plugin was read", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const cb = vi.fn();
      api.on("change", cb);
      await h.vault.externalModify(`${TASKS}/Work.md`, "# Work\n\n- [ ] Pay rent\n- [ ] Call Anna\n");
      await h.advance(300);
      expect(cb).toHaveBeenCalledTimes(1);
      expect(titles(await api.tasks({ list: "Work" }))).toEqual(["Pay rent", "Call Anna"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Change event#One call per batch]]
    it("is called once for a batch action", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d\n- [ ] e" } });
      const cb = vi.fn();
      api.on("change", cb);
      await h.click(h.button("Batch"));
      for (const t of ["a", "b", "c", "d", "e"]) await h.click(line(h.row(t)));
      expect(cb).not.toHaveBeenCalled();
      await h.click(h.button("Complete", h.$(".qx-batchbar")!));
      await h.advance(1000);
      expect(h.lines("Work").every((l) => l.startsWith("- [x]"))).toBe(true);
      expect(cb).toHaveBeenCalledTimes(1);
    });

    // @tg: verifies:: [[openspec:plugin-api#Change event#Unsubscribe]]
    it("is not called after unsubscribing", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const cb = vi.fn();
      const off = api.on("change", cb);
      off();
      await h.click(h.$(".qx-circle", h.row("Pay rent"))!);
      await h.advance(1000);
      expect(cb).not.toHaveBeenCalled();
    });

    // @tg: verifies:: [[openspec:plugin-api#Change event#Failing callback]]
    it("keeps going when a callback throws", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Pay rent" } });
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const second = vi.fn();
      api.on("change", () => {
        throw new Error("boom");
      });
      api.on("change", second);
      await expect(api.complete("Work#Pay rent")).resolves.toMatchObject({ status: "completed" });
      await settle();
      expect(h.lines("Work")).toEqual(["- [x] Pay rent ✅ 2026-12-05"]);
      expect(second).toHaveBeenCalledTimes(1);
      expect(error).toHaveBeenCalled();
      error.mockRestore();
    });

    it("drops the callbacks when the plugin is disabled", async () => {
      const { h, api } = await start({ open: false, files: { Work: "- [ ] Pay rent" } });
      const cb = vi.fn();
      api.on("change", cb);
      h.plugin.onunload();
      await h.store.addTask("Work", "Call Anna");
      await settle();
      expect(cb).not.toHaveBeenCalled();
    });
  });

  describe("errors", () => {
    // @tg: verifies:: [[openspec:plugin-api#Errors#get resolves to null]]
    it("resolves get() to null for no match", async () => {
      const { api } = await start({ files: { Work: "" } });
      expect(await api.get("Work#No such task")).toBeNull();
    });

    // @tg: verifies:: [[openspec:plugin-api#Errors#Code on the error]]
    it("puts the code on the error", async () => {
      const { api } = await start({ files: { Work: "" } });
      expect(await api.complete("Work#No such task").catch((e) => e.code)).toBe("not-found");
    });

    // @tg: verifies:: [[openspec:plugin-api#Errors#Malformed reference]]
    it("rejects a malformed reference as invalid", async () => {
      const { api } = await start({ files: { Work: "" } });
      expect(await codeOf(api.complete(42 as never))).toBe("invalid");
      expect(await codeOf(api.get({} as never))).toBe("invalid");
    });
  });

  describe("shared state with the view", () => {
    // @tg: verifies:: [[openspec:plugin-api#Shared state with the view#API change appears in the view]]
    it("shows a change made through the API in the open view", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Report" } });
      await api.addTask("Call Anna", { list: "Work" });
      await settle();
      expect(h.titles()).toEqual(["Report", "Call Anna"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Shared state with the view#View change is returned by the API]]
    it("returns a change made in the view", async () => {
      const { h, api } = await start({ files: { Work: "- [ ] Call Anna" } });
      await h.dblclick(h.$(".qx-title-text", h.row("Call Anna"))!);
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "Call Anna back";
      await h.press("Enter", {}, input);
      expect(titles(await api.tasks({ text: "back" }))).toEqual(["Call Anna back"]);
    });

    // @tg: verifies:: [[openspec:plugin-api#Shared state with the view#After disabling and enabling the plugin]]
    it("works on the open view's tasks after the plugin was disabled and enabled", async () => {
      const { h } = await start({ files: { Work: "- [ ] Report" } });
      const leaf = h.leaf!;
      // Disable: the tab stays, without the view of the old instance
      h.plugin.unload();
      // Enable: a new instance of the plugin
      h.plugin = new QxPlugin(h.app as never, { id: "quiet-tasks" } as never);
      await h.plugin.load();
      await settle();
      await h.plugin.api.addTask("Call Anna", { list: "Work" });
      await settle();
      expect(h.leaf).toBe(leaf);
      expect(h.ctx.store).toBe(h.plugin.store);
      expect(h.titles()).toEqual(["Report", "Call Anna"]);
    });
  });

  describe("stability", () => {
    // @tg: verifies:: [[openspec:plugin-api#Stability#Version check]]
    it("keeps version 2", async () => {
      const { api } = await start();
      expect(api.version === 2).toBe(true);
    });

    // @tg: verifies:: [[openspec:plugin-api#Stability#Documented members]]
    it("has exactly the documented members and task fields", async () => {
      const { api } = await start({ files: { Work: "- [ ] Report" } });
      expect(Object.keys(api)).toEqual(["version", "ready", "lists", "addTask", "tasks", "get", "complete", "setStatus", "update", "remove", "pin", "open", "on"]);
      const [t] = await api.tasks();
      expect(Object.keys(t)).toEqual([
        "id", "ref", "list", "path", "title", "status", "statusType", "date", "startDate", "deadline", "completedAt", "createdAt", "time", "repeat",
        "important", "urgent", "shelved", "postponed", "estimate", "spent", "tags", "note",
        "goals", "blockedBy", "waitingFor", "waitingSince", "links", "blockId", "parent", "subtasks",
      ]);
    });
  });
});
