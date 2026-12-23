// @vitest-environment jsdom
// UI tests for openspec/specs/waiting-for/spec.md, and for the scenarios about waiting tasks that the change
// "blocked-and-waiting-tasks" added to task-rows, sidebar and main-view
import { describe, expect, it, vi } from "vitest";
import type { TaskNode } from "../../src/store";
import type { Harness, SetupOptions } from "./harness";
import { css, setup, text } from "./harness";

/** The All view, showing completed tasks; overdue dates are kept as they are written */
const ALL = { defaultSection: "list" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
const FILLER = "zz";
const FIELDS = { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", blockedBy: "blockedBy", yes: "yes" };

function boot(files: Record<string, string>, opts: SetupOptions = {}) {
  return setup({ ...opts, files, settings: { ...ALL, ...(opts.settings ?? {}) } });
}

/** Read `content` in the list Home, save Home through the view, and return its task lines */
async function roundTrip(content: string, opts: SetupOptions = {}): Promise<string[]> {
  const h = await boot({ Home: `${content}\n- [ ] ${FILLER}` }, opts);
  await h.click(h.$(".qx-circle", h.row(FILLER))!);
  return h.lines("Home").filter((l) => !l.includes(FILLER));
}

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;

function task(h: Harness, title: string): TaskNode {
  let hit: TaskNode | null = null;
  const walk = (ts: TaskNode[]) => ts.forEach((t) => (t.title === title && !hit ? (hit = t) : null, walk(t.children)));
  for (const l of h.store.lists) walk(l.tasks);
  if (!hit) throw new Error(`No task "${title}"`);
  return hit;
}

const suggestions = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
const suggestionNames = () => suggestions().map((e) => text(e.querySelector(".qx-person-suggestion-name")));

async function pick(h: Harness, name: string) {
  const item = suggestions().find((e) => text(e.querySelector(".qx-person-suggestion-name")) === name);
  if (!item) throw new Error(`No suggestion "${name}" (have: ${suggestionNames().join(", ")})`);
  item.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  await h.advance(0);
}

/** Open "Waiting for…" for the task `title` and type `typed` into its input */
async function openWaitingFor(h: Harness, title: string, typed = ""): Promise<HTMLInputElement> {
  await h.contextmenu(line(h.row(title)));
  await h.chooseMenu("Waiting for…");
  const input = h.modal.contentEl.querySelector<HTMLInputElement>(".qx-person-input")!;
  await h.type(input, typed);
  return input;
}

async function openDrawer(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  return h.detail!;
}

const mark = (h: Harness, title: string) => line(h.row(title)).querySelector<HTMLElement>(".qx-meta-waiting");
const WAITING = { defaultSection: "waiting" as const };
const cards = (h: Harness) => h.$$(".qx-waiting-card");
const heading = (card: HTMLElement) => text(card.querySelector(".qx-waiting-card-head"));
const people = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>(".qx-deps-people .qx-dep-chip-label")].map((e) => text(e));

describe("waiting for", () => {
  describe("waiting fields in a task line", () => {
    // @tg: verifies:: [[openspec:waiting-for#Waiting fields in a task line#One person as a link]]
    it("reads a person as a link and the since date", async () => {
      const h = await boot({ Work: "- [ ] Budget figures [waiting::[[Alice]]] [since::2026-12-10]" });
      expect(h.titles()).toEqual(["Budget figures"]);
      expect(task(h, "Budget figures")).toMatchObject({ waiting: ["[[Alice]]"], since: "2026-12-10" });
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting fields in a task line#Several people, links and plain names]]
    it("reads several people, links and plain names", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::[[People/Alice|Al]],Bob Smith]" });
      expect(task(h, "a")).toMatchObject({ waiting: ["[[People/Alice|Al]]", "Bob Smith"], since: null });
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting fields in a task line#Round trip]]
    it("writes the fields back as they were read", async () => {
      const l = "- [ ] a 📅 2026-12-20 [order::1] [waiting::[[Alice]], Bob] [since::2026-12-10]";
      expect(await roundTrip(l)).toEqual([l]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting fields in a task line#Canonical form]]
    it("writes the fields in their canonical form and place", async () => {
      expect(await roundTrip("- [ ] a [since::2026-12-3] [waiting:: [[Alice]],Bob ] 📅 2026-12-20")).toEqual([
        "- [ ] a 📅 2026-12-20 [waiting::[[Alice]], Bob] [since::2026-12-03]",
      ]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting fields in a task line#Since without waiting stays in the title]]
    it("leaves a since field without a person, and an empty waiting field, in the title", async () => {
      const lines = ["- [ ] Job [since::2020-01-01]", "- [ ] a [waiting::] [since::2026-12-10]"];
      const h = await boot({ Home: `${lines.join("\n")}\n- [ ] ${FILLER}` });
      expect(h.titles().slice(0, 2)).toEqual(["Job [since::2020-01-01]", "a [waiting::] [since::2026-12-10]"]);
      expect(h.$$(".qx-meta-waiting")).toEqual([]);
      await h.click(h.$(".qx-circle", h.row(FILLER))!);
      expect(h.lines("Home").slice(0, 2)).toEqual(lines);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting fields in a task line#Completed task is not waiting]]
    it("keeps the fields of a completed task, which is not waiting", async () => {
      const l = "- [x] a [waiting::[[Alice]]] ✅ 2026-12-12";
      const h = await boot({ Home: `${l}\n- [ ] ${FILLER}` });
      expect(h.store.deps.isActionable(task(h, "a"))).toBe(false);
      await h.click(h.$(".qx-done-head")!);
      expect(mark(h, "a")).toBeNull();
      await h.click(h.$(".qx-circle", h.row(FILLER))!);
      expect(h.lines("Home")[0]).toBe(l);
    });
  });

  describe("waiting field names", () => {
    // @tg: verifies:: [[openspec:waiting-for#Waiting field names#Built-in names are always read]]
    it("reads the built-in names next to the configured ones", async () => {
      const h = await boot({ Work: "- [ ] a [Waiting::Bob] [始于::2026-12-10]\n- [ ] b [等待::Bob] [from::2026-12-10]" }, { settings: { fieldNames: { ...FIELDS, waiting: "ask", since: "from" } } });
      for (const t of ["a", "b"]) expect(task(h, t)).toMatchObject({ waiting: ["Bob"], since: "2026-12-10" });
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting field names#Written with the configured names]]
    it("writes the configured names", async () => {
      expect(await roundTrip("- [ ] a [waiting::Bob] [since::2026-12-10]", { settings: { fieldNames: { ...FIELDS, waiting: "ask", since: "from" } } })).toEqual([
        "- [ ] a [ask::Bob] [from::2026-12-10]",
      ]);
    });
  });

  describe("people", () => {
    // @tg: verifies:: [[openspec:waiting-for#People#Same note through different links]]
    it("treats links that resolve to the same note as one person", async () => {
      const h = await boot({ "People/Alice.md": "", Work: "- [ ] a [waiting::[[Alice]]]\n- [ ] b [waiting::[[People/Alice|Al]]]" }, { settings: { defaultSection: "waiting" } });
      expect(cards(h)).toHaveLength(1);
      expect(h.titles(cards(h)[0])).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#People#Plain name and link]]
    it("treats a plain name and a link with the same name as one person", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::alice]\n- [ ] b [waiting::[[Alice]]]" }, { settings: { defaultSection: "waiting" } });
      expect(cards(h)).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:waiting-for#People#Different people]]
    it("tells different people apart", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::[[Alice]]]\n- [ ] b [waiting::Bob]" }, { settings: { defaultSection: "waiting" } });
      expect(cards(h)).toHaveLength(2);
    });

    // @tg: verifies:: [[openspec:waiting-for#People]]
    it("shows a person by the link's alias", async () => {
      const h = await boot({ "People/Alice.md": "", Work: "- [ ] a [waiting::[[People/Alice|Al]]]" });
      expect(text(mark(h, "a"))).toBe("Al");
    });
  });

  describe("marking a task as waiting", () => {
    // @tg: verifies:: [[openspec:waiting-for#Marking a task as waiting#Wait for a person with a note]]
    it("adds a link to the picked note and today as the since date", async () => {
      const h = await boot({ "People/Alice.md": "", Work: "- [ ] Budget figures" }, { now: "2026-12-10T10:00" });
      await openWaitingFor(h, "Budget figures", "Ali");
      await pick(h, "Alice");
      expect(h.lines("Work")).toEqual(["- [ ] Budget figures [waiting::[[Alice]]] [since::2026-12-10]"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:waiting-for#Marking a task as waiting#Wait for a plain name]]
    it("adds the typed text as a plain name", async () => {
      const h = await boot({ Work: "- [ ] a" }, { now: "2026-12-10T10:00" });
      const input = await openWaitingFor(h, "a", "Bob");
      await h.press("Enter", {}, input);
      expect(h.lines("Work")).toEqual(["- [ ] a [waiting::Bob] [since::2026-12-10]"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Marking a task as waiting#Second person keeps the since date]]
    it("keeps the since date when another person is added", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::[[Alice]]] [since::2026-12-10]" }, { now: "2026-12-15T10:00" });
      const input = await openWaitingFor(h, "a", "Bob");
      await h.press("Enter", {}, input);
      expect(h.lines("Work")).toEqual(["- [ ] a [waiting::[[Alice]], Bob] [since::2026-12-10]"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Marking a task as waiting#Known people first]]
    it("suggests the people other tasks wait for before the notes", async () => {
      const h = await boot({ "Alice.md": "", "Bobsled.md": "", Work: "- [ ] a\n- [ ] b [waiting::Bob]" });
      await openWaitingFor(h, "a", "bo");
      expect(suggestionNames()).toEqual(["Bob", "Bobsled", "bo"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Marking a task as waiting#Same person not added twice]]
    it("does not add a person twice", async () => {
      const h = await boot({ "Alice.md": "", Work: "- [ ] a [waiting::[[Alice]]] [since::2026-12-10]" });
      const input = await openWaitingFor(h, "a", "Alice");
      expect(suggestionNames()).not.toContain("Alice");
      await h.press("Enter", {}, input);
      expect(h.lines("Work")).toEqual(["- [ ] a [waiting::[[Alice]]] [since::2026-12-10]"]);
    });
  });

  describe("follow up and answer received", () => {
    // @tg: verifies:: [[openspec:waiting-for#Follow up and answer received#Follow up tomorrow]]
    it("sets the date without touching the people, the since date or the postponed count", async () => {
      const h = await boot({ Work: "- [ ] a 📅 2026-12-15 [waiting::[[Alice]]] [since::2026-12-10]" }, { now: "2026-12-19T10:00" });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Follow up", "Tomorrow");
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-20 [waiting::[[Alice]]] [since::2026-12-10]"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Follow up and answer received#Follow up on a task without a date]]
    it("gives a task without a date the date a week from today", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::Bob] [since::2026-12-10]" }, { now: "2026-12-19T10:00" });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Follow up", "Next week");
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-26 [waiting::Bob] [since::2026-12-10]"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Work")).toEqual(["- [ ] a [waiting::Bob] [since::2026-12-10]"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Follow up and answer received#Answer received]]
    it("removes the waiting and since fields", async () => {
      const h = await boot({ Work: "- [ ] a 📅 2026-12-20 [waiting::[[Alice]], Bob] [since::2026-12-10]" });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Answer received");
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-20"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-20 [waiting::[[Alice]], Bob] [since::2026-12-10]"]);
    });
  });

  describe("waiting in the detail drawer", () => {
    const FILES = { "Alice.md": "", Work: "- [ ] a [waiting::[[Alice]], Bob] [since::2026-12-10]" };

    // @tg: verifies:: [[openspec:waiting-for#Waiting in the detail drawer#People as chips]]
    it("shows the people as chips, the since date and Answer received", async () => {
      const h = await boot(FILES);
      const d = await openDrawer(h, "a");
      expect(people(d)).toEqual(["Alice", "Bob"]);
      expect(d.querySelector<HTMLInputElement>(".qx-since-input")!.value).toBe("2026-12-10");
      expect(d.querySelector(".qx-answer-btn")).not.toBeNull();
      await h.click(d.querySelector(".qx-deps-people .qx-dep-chip-label")!);
      expect(h.app.workspace.leaves.flatMap((l) => l.opened.map((o) => o.path))).toContain("Alice.md");
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting in the detail drawer#Follow up in the drawer]]
    it("follows up from the drawer, which stays open", async () => {
      const h = await boot({ Work: "- [ ] a 📅 2026-12-15 [waiting::Bob] [since::2026-12-10]" }, { now: "2026-12-19T10:00" });
      const d = await openDrawer(h, "a");
      await h.click(d.querySelector(".qx-follow-up-btn")!);
      expect(h.menu.titles()).toEqual(["Today", "Tomorrow", "Next week"]);
      await h.chooseMenu("Tomorrow");
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-20 [waiting::Bob] [since::2026-12-10]"]);
      expect(h.$(".qx-detail")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting in the detail drawer#Change the since date]]
    it("saves a changed since date", async () => {
      const h = await boot(FILES);
      const d = await openDrawer(h, "a");
      await h.change(d.querySelector<HTMLInputElement>(".qx-since-input")!, "2026-12-08");
      expect(h.lines("Work")[0]).toContain("[since::2026-12-08]");
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting in the detail drawer#Remove one person]]
    it("removes one person with the chip's × button", async () => {
      const h = await boot(FILES);
      const d = await openDrawer(h, "a");
      await h.click(d.querySelectorAll(".qx-deps-people .qx-dep-rm")[1]);
      expect(h.lines("Work")).toEqual(["- [ ] a [waiting::[[Alice]]] [since::2026-12-10]"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting in the detail drawer#Remove the last person]]
    it("removes the since date with the last person", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::[[Alice]]] [since::2026-12-10]" });
      const d = await openDrawer(h, "a");
      await h.click(d.querySelector(".qx-deps-people .qx-dep-rm")!);
      expect(h.lines("Work")).toEqual(["- [ ] a"]);
      expect(h.detail!.querySelector(".qx-since-input")).toBeNull();
      expect(h.detail!.querySelector(".qx-answer-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting in the detail drawer#Task that does not wait]]
    it("shows only the input for a task that does not wait", async () => {
      const h = await boot({ Work: "- [ ] a" }, { now: "2026-12-10T10:00" });
      const d = await openDrawer(h, "a");
      expect(people(d)).toEqual([]);
      expect(d.querySelector(".qx-deps-people .qx-person-input")).not.toBeNull();
      expect(d.querySelector(".qx-since-input")).toBeNull();
      await h.type(d.querySelector<HTMLInputElement>(".qx-person-input")!, "Bob");
      await h.press("Enter", {}, d.querySelector<HTMLInputElement>(".qx-person-input")!);
      expect(h.lines("Work")).toEqual(["- [ ] a [waiting::Bob] [since::2026-12-10]"]);
      expect(h.detail).not.toBeNull();
    });
  });

  describe("waiting mark on rows", () => {
    // @tg: verifies:: [[openspec:waiting-for#Waiting mark on rows#Mark with age]]
    it("shows an hourglass with the person and the days waited", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::[[Alice]]] [since::2026-12-10]\n- [ ] b [waiting::Bob] [since::2026-12-19]" }, { now: "2026-12-19T10:00" });
      expect(mark(h, "a")!.querySelector(".qx-meta-waiting-ic")!.getAttribute("data-icon")).toBe("hourglass");
      expect(text(mark(h, "a"))).toBe("Alice · 9 d");
      expect(text(mark(h, "b"))).toBe("Bob · today");
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting mark on rows#Several people without a since date]]
    it("lists several people without an age when there is no since date", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::[[Alice]], Bob]" });
      expect(text(mark(h, "a"))).toBe("Alice, Bob");
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting mark on rows#Completed task]]
    it("shows no mark on a completed task", async () => {
      const h = await boot({ Work: "- [x] a [waiting::[[Alice]]] ✅ 2026-12-12" });
      await h.click(h.$(".qx-done-head")!);
      expect(mark(h, "a")).toBeNull();
    });
  });

  describe("waiting for board", () => {

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Cards by person]]
    it("shows one card per person, the longest waiting first", async () => {
      const h = await boot(
        { Work: "- [ ] a [waiting::[[Alice]]] [since::2026-12-10]\n- [ ] b [waiting::[[Alice]]] [since::2026-12-15]\n- [ ] c [waiting::[[Alice]], Bob] [since::2026-12-17]" },
        { now: "2026-12-19T10:00", settings: WAITING }
      );
      expect(cards(h).map(heading)).toEqual(["Alice · 3 tasks · oldest 9 days", "Bob · 1 task · oldest 2 days"]);
      expect(h.titles(cards(h)[0])).toEqual(["a", "b", "c"]);
      expect(h.titles(cards(h)[1])).toEqual(["c"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Waiting subtask]]
    it("lists a waiting subtask with the title of its task", async () => {
      const h = await boot({ Work: "- [ ] Trip\n  - [ ] Ask for leave [waiting::Bob] [since::2026-12-18]" }, { now: "2026-12-19T10:00", settings: WAITING });
      expect(cards(h).map(heading)).toEqual(["Bob · 1 task · oldest 1 day"]);
      expect(h.titles(cards(h)[0])).toEqual(["Ask for leave"]);
      expect(text(line(h.row("Ask for leave")).querySelector(".qx-meta-parent"))).toBe("Trip");
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Completed tasks are left out]]
    it("leaves completed tasks out while Hide completed is on", async () => {
      const h = await setup({ files: { Work: "- [x] d [waiting::Bob] ✅ 2026-12-12\n- [ ] e [waiting::Carol]" }, settings: WAITING });
      expect(cards(h).map(heading)).toEqual(["Carol · 1 task"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Open the person's note]]
    it("opens the person's note from the card's heading", async () => {
      const h = await boot({ "People/Alice.md": "", Work: "- [ ] a [waiting::[[Alice]]]" }, { settings: WAITING });
      await h.click(cards(h)[0].querySelector("a.qx-waiting-person")!);
      expect(h.app.workspace.leaves.flatMap((l) => l.opened.map((o) => o.path))).toContain("People/Alice.md");
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Task without a since date]]
    it("lists tasks without a since date last", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::Bob]\n- [ ] b [waiting::Bob] [since::2026-12-18]" }, { now: "2026-12-19T10:00", settings: WAITING });
      expect(h.titles(cards(h)[0])).toEqual(["b", "a"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Nobody to wait for]]
    it("explains how to mark a task as waiting when nobody is waited for", async () => {
      const h = await boot({ Work: "- [ ] a" }, { settings: WAITING });
      expect(text(h.$(".qx-empty"))).toContain('"Waiting for…" in a task\'s menu');
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board#Answer received on the board]]
    it("drops the card once its only task's answer is received", async () => {
      const h = await boot({ Work: "- [ ] a [waiting::Bob]\n- [ ] b [waiting::Carol]" }, { settings: WAITING });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Answer received");
      expect(cards(h).map(heading)).toEqual(["Carol · 1 task"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board]]
    it("applies the search and the list filter", async () => {
      const h = await boot({ Work: "- [ ] report [waiting::Bob]", Home: "- [ ] keys [waiting::Carol]" }, { settings: WAITING });
      await h.type(h.$(".qx-search") as HTMLInputElement, "keys");
      expect(cards(h).map(heading)).toEqual(["Carol · 1 task"]);
    });
  });

  describe("order and completed tasks", () => {
    // @tg: verifies:: [[openspec:waiting-for#Order and completed tasks in Waiting for#Priority first in a card]]
    it("sorts a card by priority, then by the waiting time", async () => {
      const h = await boot(
        { Work: "- [ ] a [waiting::Bob] [since::2026-12-10]\n- [ ] b 🔺 [waiting::Bob] [since::2026-12-15]\n- [ ] c [waiting::Bob] [since::2026-12-08]" },
        { now: "2026-12-19T10:00", settings: WAITING }
      );
      expect(h.titles(cards(h)[0])).toEqual(["b", "c", "a"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Order and completed tasks in Waiting for#Sort button in Waiting for]]
    it("follows the sort button", async () => {
      const h = await boot(
        { Work: "- [ ] a 🔺 📅 2026-12-20 [waiting::Bob]\n- [ ] c [waiting::Bob] [since::2026-12-01]\n- [ ] b 📅 2026-12-18 [waiting::Bob]" },
        { now: "2026-12-10T10:00", settings: WAITING }
      );
      expect(h.titles(cards(h)[0])).toEqual(["a", "b", "c"]);
      await h.click(h.$(".qx-sort")!);
      expect(h.titles(cards(h)[0])).toEqual(["b", "a", "c"]);
      await h.click(h.$(".qx-sort")!);
      expect(h.titles(cards(h)[0])).toEqual(["a", "c", "b"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Order and completed tasks in Waiting for#Show completed tasks in Waiting for]]
    it("lists completed tasks in a group of their own while Hide completed is off", async () => {
      const h = await setup({
        files: { Work: "- [x] c [waiting::Carol] ✅ 2026-12-12\n- [ ] p\n  - [x] b [waiting::Bob] ✅ 2026-12-12\n- [ ] a [waiting::Bob]" },
        settings: WAITING,
      });
      expect(cards(h).map(heading)).toEqual(["Bob · 1 task"]);
      await h.click(h.$(".qx-hide-done-btn")!);
      expect(cards(h).map(heading)).toEqual(["Bob · 1 task", "Carol · 0 tasks"]);
      expect(cards(h).map((c) => text(c.querySelector(".qx-done-head")))).toEqual(["Completed (1)", "Completed (1)"]);
      await h.click(cards(h)[0].querySelector(".qx-done-head")!);
      expect(h.titles(cards(h)[0])).toEqual(["a", "b"]);
      expect(text(line(h.row("b")).querySelector(".qx-meta-parent"))).toBe("p");
    });
  });

  describe("waiting for board on phones", () => {
    // @tg: verifies:: [[openspec:waiting-for#Waiting for board on phones#One column]]
    it("stacks the cards in one column, opened from the sidebar drawer", async () => {
      const h = await setup({ files: { Work: "- [ ] a [waiting::[[Alice]]] [since::2026-12-01]\n- [ ] b [waiting::Bob]" }, coarse: true, width: 400 });
      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.click(h.railItem("Waiting for"));
      expect(text(h.$(".qx-header .qx-title"))).toBe("Waiting for");
      const wrap = h.$(".qx-waiting-board")!;
      expect(css(wrap).flexDirection).toBe("column");
      expect(css(wrap).width).toBe("100%");
      expect(cards(h).map((c) => text(c.querySelector(".qx-waiting-person")))).toEqual(["Alice", "Bob"]);
    });

    // @tg: verifies:: [[openspec:waiting-for#Waiting for board on phones#Follow up by long-press]]
    it("offers Follow up in the long-press menu", async () => {
      const h = await setup({ files: { Work: "- [ ] a [waiting::Bob] [since::2026-12-10]" }, coarse: true, now: "2026-12-19T10:00", settings: { defaultSection: "waiting" } });
      await h.touch(line(h.row("a")), { x: 10, y: 10 }, { x: 10, y: 10 }, 500);
      await h.chooseMenu("Follow up", "Today");
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-19 [waiting::Bob] [since::2026-12-10]"]);
    });
  });
});

describe("waiting tasks elsewhere", () => {
  // @tg: verifies:: [[openspec:task-rows#Task menu#Menu of a waiting task]]
  it("offers Follow up and Answer received in the menu of a waiting task", async () => {
    const h = await boot({ Work: "- [ ] a [waiting::[[Alice]]]\n- [ ] b" });
    await h.contextmenu(line(h.row("a")));
    expect(h.menu.titles()).toEqual(expect.arrayContaining(["Blocked by…", "Waiting for…", "Follow up", "Answer received"]));
    expect(h.menuItem("Follow up").submenu!.titles()).toEqual(["Today", "Tomorrow", "Next week"]);
    await h.contextmenu(line(h.row("b")));
    expect(h.menu.titles()).not.toContain("Follow up");
    expect(h.menu.titles()).not.toContain("Answer received");
  });

  // @tg: verifies:: [[openspec:sidebar#Section counts#Count of Waiting for]]
  it("counts open waiting tasks and subtasks in the badge of Waiting for", async () => {
    const h = await boot({ Work: "- [ ] a [waiting::[[Alice]]]\n- [ ] p\n  - [ ] s [waiting::Bob]\n- [x] d [waiting::[[Alice]]] ✅ 2026-12-05" });
    expect(text(h.railItem("Waiting for").querySelector(".qx-rail-badge"))).toBe("2");
  });

  // @tg: verifies:: [[openspec:sidebar#Section entries and counts#Group headings]]
  it("lists Waiting for under Tasks and switches to it", async () => {
    const h = await boot({ Work: "- [ ] a [waiting::Bob]" });
    await h.click(h.railItem("Waiting for"));
    expect(h.railItem("Waiting for").classList).toContain("is-active");
    expect(cards(h)).toHaveLength(1);
  });
});

describe("dragging in waiting for", () => {
  const marked = (h: Harness) => h.$$(".is-drag-over, .is-drop-before, .is-drop-after, .is-drop-into");

  // @tg: verifies:: [[openspec:waiting-for#Dragging in Waiting for#Subtask on a subtask's row]]
  it("places a subtask before or right after a subtask that has a row of its own", async () => {
    const h = await boot({ Work: "- [ ] p\n  - [ ] x [waiting::Bob]\n  - [ ] y\n- [ ] q\n  - [ ] s [waiting::Bob]" }, { settings: WAITING });
    vi.spyOn(line(h.row("x")), "getBoundingClientRect").mockReturnValue({ left: 0, width: 400, top: 100, height: 40, bottom: 140 } as DOMRect);
    const drag = await h.dragAcross(h.row("s"), [line(h.row("x")), 110], [line(h.row("x")), 130]);
    expect(marked(h)).toEqual([h.row("x")]);
    expect(h.row("x").classList).toContain("is-drop-after");
    await drag.drop();
    expect(h.lines("Work").map((l) => l.replace(/ \[waiting.*/, ""))).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] s", "  - [ ] y", "- [ ] q"]);
    await h.drag(h.row("s"), line(h.row("x")));
    expect(h.lines("Work").map((l) => l.replace(/ \[waiting.*/, ""))).toEqual(["- [ ] p", "  - [ ] s", "  - [ ] x", "  - [ ] y", "- [ ] q"]);
  });

  // @tg: verifies:: [[openspec:waiting-for#Dragging in Waiting for#Drop on another card]]
  it("refuses a task on another person's card", async () => {
    const h = await boot({ Work: "- [ ] a [waiting::Alice]\n- [ ] b [waiting::Bob]" }, { settings: WAITING });
    const before = h.file("Work");
    const bob = cards(h).find((c) => c.dataset.person !== cards(h)[0].dataset.person)!;
    const drag = await h.dragAcross(h.row("a"), bob.querySelector(".qx-list-sec-head")!);
    expect(marked(h)).toEqual([]);
    await drag.drop();
    expect(h.file("Work")).toBe(before);
  });
});

describe("batch mode in Waiting for", () => {
  // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Select all tasks of a person]]
  it("selects every task of a person with the checkbox in the heading", async () => {
    const h = await boot({ Home: "- [ ] a [waiting::Alice]\n- [ ] t\n  - [ ] b [waiting::Alice]\n- [ ] c [waiting::Bob]" }, { settings: { defaultSection: "waiting" } });
    await h.click(h.button("Batch", h.header));
    const card = h.$$(".qx-waiting-card").find((c) => text(c).includes("Alice"))!;
    await h.click(card.querySelector<HTMLElement>(".qx-waiting-card-head input[type=checkbox]")!);
    expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    expect(text(card.querySelector(".qx-waiting-card-head .qx-batch-chip"))).toBe("2 tasks selected");
  });
});
