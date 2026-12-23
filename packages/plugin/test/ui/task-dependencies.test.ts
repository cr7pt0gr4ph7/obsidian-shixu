// @vitest-environment jsdom
// UI tests for openspec/specs/task-dependencies/spec.md, and for the scenarios about blocked and actionable tasks that
// the change "blocked-and-waiting-tasks" added to task-operations, list-boards, matrix-board, sidebar and task-rows
import { describe, expect, it } from "vitest";
import type { TaskNode } from "../../src/store";
import type { Harness, SetupOptions } from "./harness";
import { setup, text } from "./harness";

/** The All view, showing completed tasks; overdue dates are kept as they are written */
const ALL = { defaultSection: "list" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
/** A filler task: completing it makes the plugin save its list */
const FILLER = "zz";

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

/** The task titled `title` in any list, subtasks included */
function task(h: Harness, title: string): TaskNode {
  let hit: TaskNode | null = null;
  const walk = (ts: TaskNode[]) => ts.forEach((t) => (t.title === title && !hit ? (hit = t) : null, walk(t.children)));
  for (const l of h.store.lists) walk(l.tasks);
  if (!hit) throw new Error(`No task "${title}"`);
  return hit;
}

const blocked = (h: Harness, title: string) => h.store.deps.isBlocked(task(h, title));
const lock = (h: Harness, title: string) => line(h.row(title)).querySelector<HTMLElement>(".qx-meta-lock");
const suggestions = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
const suggestionTitles = () => suggestions().map((e) => text(e.querySelector(".qx-task-suggestion-title")));

/** Open "Blocked by…" for the task `title` and show the suggestions */
async function openBlockedBy(h: Harness, title: string): Promise<HTMLInputElement> {
  await h.contextmenu(line(h.row(title)));
  await h.chooseMenu("Blocked by…");
  const input = h.modal.contentEl.querySelector<HTMLInputElement>(".qx-blocker-input")!;
  await h.type(input, "");
  return input;
}

async function pickSuggestion(h: Harness, title: string) {
  const item = suggestions().find((e) => text(e.querySelector(".qx-task-suggestion-title")) === title);
  if (!item) throw new Error(`No suggestion "${title}" (have: ${suggestionTitles().join(", ")})`);
  item.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  await h.advance(0);
}

async function openDrawer(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  return h.detail!;
}

const chips = (root: Element, sel: string) => [...root.querySelectorAll<HTMLElement>(`${sel} .qx-dep-chip`)];
const chipLabels = (root: Element, sel: string) => chips(root, sel).map((c) => text(c.querySelector(".qx-dep-chip-label")));

describe("task dependencies", () => {
  describe("blocked-by links in a task line", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by links in a task line#Field form]]
    it("reads the blockers of a blockedBy field and removes them from the title", async () => {
      const h = await boot({ Work: "- [ ] Book payment [blockedBy::[[Work#^inv1]], [[Home#^key]]]" });
      expect(h.titles()).toEqual(["Book payment"]);
      expect(task(h, "Book payment").blockedBy).toEqual(["Work#^inv1", "Home#^key"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by links in a task line#Emoji form]]
    it("reads ⛔ followed by a link, with or without a space after it", async () => {
      const h = await boot({ Work: "- [ ] Book payment ⛔[[Work#^inv1]] ⛔ [[Home#^key]]" });
      expect(h.titles()).toEqual(["Book payment"]);
      expect(task(h, "Book payment").blockedBy).toEqual(["Work#^inv1", "Home#^key"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by links in a task line#Both forms on one line]]
    it("reads both forms on one line and counts a link named twice once", async () => {
      const h = await boot({ Work: "- [ ] b ⛔[[Work#^inv1]] [blockedBy::[[Work#^inv1]], [[Home#^key]]]" });
      expect(task(h, "b").blockedBy).toEqual(["Work#^inv1", "Home#^key"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by links in a task line#Link with path and alias is kept]]
    it("keeps a link with a path and an alias as it was written", async () => {
      expect(await roundTrip("- [ ] b [blockedBy::[[Lists/Work#^inv1|Send invoice]]]")).toEqual(["- [ ] b [blockedBy::[[Lists/Work#^inv1|Send invoice]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by links in a task line#Tasks plugin id stays in the title]]
    it("leaves the Tasks plugin's ⛔ id in the title", async () => {
      const h = await boot({ Work: "- [ ] b ⛔ abc123" });
      expect(h.titles()).toEqual(["b ⛔ abc123"]);
      expect(task(h, "b ⛔ abc123").blockedBy).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by links in a task line#Blockers next to other attributes]]
    it("reads blockers between a repeat rule, a date and a block id", async () => {
      const h = await boot({ Work: "- [ ] b 🔁 every week ⛔[[Work#^inv1]] 📅 2026-12-07 ^b1" });
      expect(task(h, "b")).toMatchObject({ title: "b", repeat: "every week", due: "2026-12-07", blockId: "b1", blockedBy: ["Work#^inv1"] });
    });
  });

  describe("writing blocked-by links", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Writing blocked-by links#Written as a field]]
    it("writes the blockers as one field with emoji shorthands off", async () => {
      expect(await roundTrip("- [ ] b ⛔[[Work#^inv1]] ⛔[[Home#^key]] 📅 2026-12-07")).toEqual(["- [ ] b 📅 2026-12-07 [blockedBy::[[Work#^inv1]], [[Home#^key]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Writing blocked-by links#Written as emojis]]
    it("writes one ⛔ per blocker with emoji shorthands on", async () => {
      const lines = await roundTrip("- [ ] b [blockedBy::[[Work#^inv1]], [[Home#^key]]] 📅 2026-12-07", { settings: { emojiShorthands: true } });
      expect(lines).toEqual(["- [ ] b 📅 2026-12-07 ⛔[[Work#^inv1]] ⛔[[Home#^key]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Writing blocked-by links#Position on the line]]
    it("writes the blockers after the order field and before the completion date and the block id", async () => {
      const h = await boot({ Home: "- [ ] b [blockedBy::[[Work#^inv1]]] [order::2] ^b1" });
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.lines("Home")).toEqual(["- [x] b [order::2] [blockedBy::[[Work#^inv1]]] ✅ 2026-12-05 ^b1"]);
    });
  });

  describe("blocked-by field name", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by field name#Built-in names are always read]]
    it("reads the built-in English and Chinese names next to the configured one", async () => {
      const h = await boot(
        { Work: "- [ ] a [BlockedBy::[[Work#^x]]]\n- [ ] b [受阻于::[[Work#^x]]]\n- [ ] c [after::[[Work#^x]]]" },
        { settings: { fieldNames: { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", blockedBy: "after", waiting: "waiting", since: "since", yes: "yes" } } }
      );
      for (const t of ["a", "b", "c"]) expect(task(h, t).blockedBy).toEqual(["Work#^x"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blocked-by field name#Written with the configured name]]
    it("writes the configured name", async () => {
      const fieldNames = { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", blockedBy: "after", waiting: "waiting", since: "since", yes: "yes" };
      expect(await roundTrip("- [ ] a [blockedBy::[[Work#^x]]]", { settings: { fieldNames } })).toEqual(["- [ ] a [after::[[Work#^x]]]"]);
    });
  });

  describe("blockers and blocked tasks", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Blocked by an open task]]
    it("blocks a task while its blocker is open", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment [blockedBy::[[Work#^inv1]]]" });
      expect(blocked(h, "Book payment")).toBe(true);
      expect(blocked(h, "Send invoice")).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Completed and failed blockers do not block]]
    it("does not block a task whose blockers are completed or failed", async () => {
      const h = await boot({ Work: "- [x] a ✅ 2026-12-05 ^a1\n- [-] c ❌ 2026-12-05 ^c1\n- [ ] b [blockedBy::[[Work#^a1]], [[Work#^c1]]]" });
      expect(blocked(h, "b")).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#One open blocker is enough]]
    it("blocks a task while one of its blockers is open", async () => {
      const h = await boot({ Work: "- [x] a ✅ 2026-12-05 ^a1\n- [ ] c ^c1\n- [ ] b [blockedBy::[[Work#^a1]], [[Work#^c1]]]" });
      expect(blocked(h, "b")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Blocker in another list]]
    it("finds a blocker in another list", async () => {
      const h = await boot({ Home: "- [ ] Find the key ^key", Work: "- [ ] b [blockedBy::[[Home#^key]]]" });
      expect(blocked(h, "b")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Blocker in an ordinary note]]
    it("follows a blocker in a note outside the task folder through the metadata cache, without reloading", async () => {
      const h = await boot({ "Projects/Move.md": "- [ ] Sign the lease ^lease\n", Work: "- [ ] Order the van [blockedBy::[[Move#^lease]]]" });
      expect(blocked(h, "Order the van")).toBe(true);
      expect(lock(h, "Order the van")).not.toBeNull();
      await h.vault.externalModify("Projects/Move.md", "- [x] Sign the lease ^lease\n");
      await h.advance(0);
      expect(blocked(h, "Order the van")).toBe(false);
      expect(lock(h, "Order the van")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Unknown blockers do not block]]
    it("treats links without a block id, to a missing block or file, or to a paragraph as unknown blockers", async () => {
      const h = await boot({ "Move.md": "Some text ^para\n", Work: "- [ ] a [blockedBy::[[Move#^para]], [[Move#^gone]], [[Nowhere#^x]], [[Move]]]" });
      expect(blocked(h, "a")).toBe(false);
      const blockers = h.store.deps.blockers(task(h, "a"));
      expect(blockers).toHaveLength(4);
      expect(blockers.every((b) => b.target === null)).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Only direct blockers count]]
    it("counts only direct blockers", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [x] b [blockedBy::[[Work#^a1]]] ✅ 2026-12-05 ^b1\n- [ ] c [blockedBy::[[Work#^b1]]]" });
      expect(blocked(h, "c")).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Completed task is not blocked]]
    it("never blocks a completed task", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [x] b [blockedBy::[[Work#^a1]]] ✅ 2026-12-05" });
      expect(blocked(h, "b")).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Blocked subtask]]
    it("blocks a subtask without blocking its parent", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] p\n  - [ ] s [blockedBy::[[Work#^a1]]]" });
      expect(blocked(h, "s")).toBe(true);
      expect(blocked(h, "p")).toBe(false);
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      expect(lock(h, "s")).not.toBeNull();
      expect(lock(h, "p")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers and blocked tasks#Circular blockers]]
    it("blocks both tasks of a circle", async () => {
      const h = await boot({ Work: "- [ ] a [blockedBy::[[Work#^b1]]] ^a1\n- [ ] b [blockedBy::[[Work#^a1]]] ^b1" });
      expect(blocked(h, "a")).toBe(true);
      expect(blocked(h, "b")).toBe(true);
    });
  });

  describe("actionable tasks", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Actionable tasks#Blocked and waiting tasks are not actionable]]
    it("counts open tasks that are neither blocked nor waiting as actionable", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]\n- [ ] c [waiting::[[Alice]]]" });
      expect(["a", "b", "c"].map((t) => h.store.deps.isActionable(task(h, t)))).toEqual([true, false, false]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Actionable tasks#Actionable again when the blocker is done]]
    it("makes a task actionable once its blocker is completed", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]" });
      expect(h.store.deps.isActionable(task(h, "b"))).toBe(false);
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.store.deps.isActionable(task(h, "b"))).toBe(true);
    });
  });

  describe("choosing blockers", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#Add a blocker in the same list]]
    it("gives the blocker a new block id and links the task to it", async () => {
      const h = await boot({ Work: "- [ ] Send invoice\n- [ ] Book payment" });
      await openBlockedBy(h, "Book payment");
      await pickSuggestion(h, "Send invoice");
      const [first, second] = h.lines("Work");
      const id = /^- \[ \] Send invoice \^([a-z0-9]{6})$/.exec(first)?.[1];
      expect(id).toBeTruthy();
      expect(second).toBe(`- [ ] Book payment [blockedBy::[[Work#^${id}]]]`);
      expect(h.modals).toHaveLength(0);
      expect(blocked(h, "Book payment")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#Existing block id is used]]
    it("uses the block id the blocker has", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment" });
      await openBlockedBy(h, "Book payment");
      await pickSuggestion(h, "Send invoice");
      expect(h.lines("Work")).toEqual(["- [ ] Send invoice ^inv1", "- [ ] Book payment [blockedBy::[[Work#^inv1]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#Blocker in another list]]
    it("links to a blocker in another list by the list's name", async () => {
      const h = await boot({ Home: "- [ ] Find the key ^key", Work: "- [ ] b" });
      await openBlockedBy(h, "b");
      await pickSuggestion(h, "Find the key");
      expect(h.lines("Work")).toEqual(["- [ ] b [blockedBy::[[Home#^key]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#Same list first]]
    it("suggests the tasks of the same list first, and not the task itself", async () => {
      const h = await boot({ Home: "- [ ] c", Work: "- [ ] a\n- [ ] b" }, { settings: { listOrder: ["Home", "Work"] } });
      await openBlockedBy(h, "a");
      expect(suggestionTitles()).toEqual(["b", "c"]);
      expect(text(suggestions()[1].querySelector(".qx-task-suggestion-list"))).toBe("Home");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#No circular choice]]
    it("does not suggest tasks that the task blocks, directly or through others", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]] ^b1\n- [ ] c [blockedBy::[[Work#^b1]]]\n- [ ] d" });
      await openBlockedBy(h, "a");
      expect(suggestionTitles()).toEqual(["d"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#Subtasks and completed tasks are not offered]]
    it("offers only open top-level tasks", async () => {
      const h = await boot({ Work: "- [ ] a\n- [ ] p\n  - [ ] s\n- [x] d ✅ 2026-12-04" });
      await openBlockedBy(h, "a");
      expect(suggestionTitles()).toEqual(["p"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#Blocker for a subtask]]
    it("lets a subtask be blocked, without offering its parent", async () => {
      const h = await boot({ Work: "- [ ] p\n  - [ ] s\n- [ ] a" });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await openBlockedBy(h, "s");
      expect(suggestionTitles()).toEqual(["a"]);
      await pickSuggestion(h, "a");
      expect(blocked(h, "s")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers#One undo step across lists]]
    it("undoes the new block id and the link in one step", async () => {
      const h = await boot({ Home: "- [ ] Find the key", Work: "- [ ] b" });
      await openBlockedBy(h, "b");
      await pickSuggestion(h, "Find the key");
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] Find the key \^[a-z0-9]{6}$/);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] Find the key"]);
      expect(h.lines("Work")).toEqual(["- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Choosing blockers]]
    it("narrows the suggestions by the typed words", async () => {
      const h = await boot({ Work: "- [ ] a\n- [ ] Send invoice\n- [ ] Book payment" });
      const input = await openBlockedBy(h, "a");
      await h.type(input, "inv");
      expect(suggestionTitles()).toEqual(["Send invoice"]);
    });
  });

  describe("blockers in the detail drawer", () => {
    const FILES = { Work: "- [ ] a ^a1\n- [x] c ✅ 2026-12-05 ^c1\n- [ ] b [blockedBy::[[Work#^a1]], [[Work#^c1]], [[Work#^gone]]]" };

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer#Chips for blockers]]
    it("lists the blockers as chips, completed ones struck through and unknown ones as not found", async () => {
      const h = await boot(FILES);
      const d = await openDrawer(h, "b");
      expect(chipLabels(d, ".qx-deps-blockers")).toEqual(["a", "c", "Work#^gone"]);
      const [a, c, gone] = chips(d, ".qx-deps-blockers");
      expect(a.classList).not.toContain("is-done");
      expect(c.classList).toContain("is-done");
      expect(text(gone.querySelector(".qx-dep-chip-note"))).toBe("Not found");
      expect(d.querySelector(".qx-deps-blockers .qx-blocker-input")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer#Remove a blocker]]
    it("removes a blocker with its × button, and the blocker keeps its block id", async () => {
      const h = await boot(FILES);
      const d = await openDrawer(h, "b");
      await h.click(chips(d, ".qx-deps-blockers")[0].querySelector(".qx-dep-rm")!);
      expect(h.lines("Work")).toEqual(["- [ ] a ^a1", "- [x] c ✅ 2026-12-05 ^c1", "- [ ] b [blockedBy::[[Work#^c1]], [[Work#^gone]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer#Open a blocker]]
    it("shows the blocker in the drawer when its chip is clicked", async () => {
      const h = await boot(FILES);
      const d = await openDrawer(h, "b");
      await h.click(chips(d, ".qx-deps-blockers")[0].querySelector(".qx-dep-chip-label")!);
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("a");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer#Open a blocker in a note]]
    it("opens a blocker in a note at its line", async () => {
      const h = await boot({ "Move.md": "# Move\n\n- [ ] Sign the lease ^lease\n", Work: "- [ ] b [blockedBy::[[Move#^lease]]]" });
      const d = await openDrawer(h, "b");
      expect(chipLabels(d, ".qx-deps-blockers")).toEqual(["Sign the lease"]);
      await h.click(chips(h.detail!, ".qx-deps-blockers")[0].querySelector(".qx-dep-chip-label")!);
      const opened = h.app.workspace.leaves.flatMap((l) => l.opened);
      expect(opened).toContainEqual({ path: "Move.md", state: { active: true, eState: { line: 2 } } });
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer#Blocks row]]
    it("shows the tasks a task blocks in a row Blocks", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]" });
      const d = await openDrawer(h, "a");
      expect(chipLabels(d, ".qx-deps-blocks")).toEqual(["b"]);
      expect(chips(d, ".qx-deps-blockers")).toEqual([]);
      expect(d.querySelector(".qx-deps-blockers .qx-blocker-input")).not.toBeNull();
      await h.click(chips(d, ".qx-deps-blocks")[0].querySelector(".qx-dep-chip-label")!);
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("b");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer#Circular blockers are named]]
    it("marks a blocker that is blocked by the task as circular", async () => {
      const h = await boot({ Work: "- [ ] a [blockedBy::[[Work#^b1]]] ^a1\n- [ ] b [blockedBy::[[Work#^a1]]] ^b1" });
      const d = await openDrawer(h, "a");
      expect(text(chips(d, ".qx-deps-blockers")[0])).toContain("Circular");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers in the detail drawer]]
    it("adds a blocker from the drawer's input and shows the rows of a completed task without it", async () => {
      const h = await boot({ Work: "- [ ] a\n- [ ] b\n- [x] c [blockedBy::[[Work#^x1]]] ✅ 2026-12-05\n- [ ] d ^x1" });
      let d = await openDrawer(h, "b");
      await h.type(d.querySelector<HTMLInputElement>(".qx-blocker-input")!, "");
      await pickSuggestion(h, "a");
      expect(h.lines("Work")[1]).toMatch(/^- \[ \] b \[blockedBy::\[\[Work#\^[a-z0-9]{6}\]\]\]$/);
      expect(chipLabels(h.detail!, ".qx-deps-blockers")).toEqual(["a"]);
      await h.click(h.$(".qx-done-head")!);
      d = await openDrawer(h, "c");
      expect(chipLabels(d, ".qx-deps-blockers")).toEqual(["d"]);
      expect(d.querySelector(".qx-blocker-input")).toBeNull();
      expect(d.querySelector(".qx-dep-rm")).toBeNull();
    });
  });

  describe("lock mark on blocked rows", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Lock mark on blocked rows#Lock on a blocked row]]
    it("shows a lock with the titles of the open blockers at the start of the meta", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment 📅 2026-12-07 [blockedBy::[[Work#^inv1]]]" });
      const meta = line(h.row("Book payment")).querySelector(".qx-task-meta")!;
      expect(meta.firstElementChild?.classList).toContain("qx-meta-lock");
      expect(lock(h, "Book payment")!.getAttribute("aria-label")).toBe("Blocked by Send invoice");
      expect(lock(h, "Send invoice")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-dependencies#Lock mark on blocked rows#Lock disappears]]
    it("removes the lock once the blocker is completed", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment [blockedBy::[[Work#^inv1]]]" });
      await h.click(h.$(".qx-circle", h.row("Send invoice"))!);
      expect(lock(h, "Book payment")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-dependencies#Lock mark on blocked rows#Completing a blocked task]]
    it("completes a blocked task from its circle without a question", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment [blockedBy::[[Work#^inv1]]]" });
      await h.click(h.$(".qx-circle", h.row("Book payment"))!);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Work")[1]).toBe("- [x] Book payment [blockedBy::[[Work#^inv1]]] ✅ 2026-12-05");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Lock mark on blocked rows]]
    it("shows the lock on every board, e.g. in My day", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment 📅 2026-12-05 [blockedBy::[[Work#^inv1]]]" }, { settings: { defaultSection: "day" } });
      expect(lock(h, "Book payment")).not.toBeNull();
    });
  });

  describe("notice when a task is unblocked", () => {
    const FILES = { Work: "- [ ] Send invoice ^inv1\n- [ ] Book payment [blockedBy::[[Work#^inv1]]]" };

    // @tg: verifies:: [[openspec:task-dependencies#Notice when a task is unblocked#Last blocker completed]]
    it("says which task is unblocked when its last blocker is completed", async () => {
      const h = await boot(FILES);
      await h.click(h.$(".qx-circle", h.row("Send invoice"))!);
      expect(h.notices).toContain("Book payment is now unblocked");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Notice when a task is unblocked#Blocker failed]]
    it("says so when the blocker is marked as failed", async () => {
      const h = await boot(FILES);
      await h.contextmenu(line(h.row("Send invoice")));
      await h.chooseMenu("Mark failed");
      expect(h.notices).toContain("Book payment is now unblocked");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Notice when a task is unblocked#Another blocker is still open]]
    it("says nothing while another blocker is open", async () => {
      const h = await boot({ Work: "- [ ] Send invoice ^inv1\n- [ ] Find the key ^key\n- [ ] Book payment [blockedBy::[[Work#^inv1]], [[Work#^key]]]" });
      await h.click(h.$(".qx-circle", h.row("Send invoice"))!);
      expect(h.notices.filter((n) => n.includes("unblocked"))).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Notice when a task is unblocked#Several tasks unblocked]]
    it("counts the tasks when several are unblocked", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]\n- [ ] c [blockedBy::[[Work#^a1]]]" });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.notices).toContain("2 tasks are now unblocked");
    });

    // @tg: verifies:: [[openspec:task-dependencies#Notice when a task is unblocked]]
    it("says so when the last blocker is deleted", async () => {
      const h = await boot(FILES);
      await h.contextmenu(line(h.row("Send invoice")));
      await h.chooseMenu("Delete");
      expect(h.notices).toContain("Book payment is now unblocked");
    });
  });

  describe("blockers when tasks are deleted, moved or repeated", () => {
    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated#Delete a blocker]]
    it("removes the links to a deleted blocker, and undo brings both back", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]" });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Delete");
      expect(h.lines("Work")).toEqual(["- [ ] b"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Work")).toEqual(["- [ ] a ^a1", "- [ ] b [blockedBy::[[Work#^a1]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated#Move a blocker to another list]]
    it("rewrites the links when the blocker moves to another list", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]", Home: "" });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to list", "Home");
      expect(h.lines("Work")).toEqual(["- [ ] b [blockedBy::[[Home#^a1]]]"]);
      expect(h.lines("Home")).toEqual(["- [ ] a ^a1"]);
      expect(blocked(h, "b")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
    it("rewrites the links when the blocker is nested into a task of another list", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]", Home: "- [ ] p" });
      await h.store.nestTasks([task(h, "a").id], task(h, "p").id);
      await h.advance(0);
      expect(h.lines("Work")).toEqual(["- [ ] b [blockedBy::[[Home#^a1]]]"]);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] a ^a1"]);
      expect(blocked(h, "b")).toBe(true);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Work")).toEqual(["- [ ] a ^a1", "- [ ] b [blockedBy::[[Work#^a1]]]"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
    it("rewrites the links when a batch selection with the blocker is dragged into another list", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]", Home: "- [ ] p" });
      await h.store.batchMoveTo([task(h, "a").id], "Home", null);
      await h.advance(0);
      expect(h.lines("Work")).toEqual(["- [ ] b [blockedBy::[[Home#^a1]]]"]);
      expect(blocked(h, "b")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
    it("rewrites the links when a blocking subtask is dragged under a task of another list", async () => {
      const h = await boot({ Work: "- [ ] q\n  - [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]", Home: "- [ ] p" });
      await h.store.batchMoveSubtasks([task(h, "a").id], task(h, "p").id, null);
      await h.advance(0);
      expect(h.lines("Work")).toEqual(["- [ ] q", "- [ ] b [blockedBy::[[Home#^a1]]]"]);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] a ^a1"]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
    it("rewrites the links when a cut blocker is pasted into another list", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]", Home: "- [ ] p" });
      await h.store.pasteTasks({ list: "Home", afterId: task(h, "p").id, cutIds: [task(h, "a").id] });
      await h.advance(0);
      expect(h.lines("Work")).toEqual(["- [ ] b [blockedBy::[[Home#^a1]]]"]);
      expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] a ^a1"]);
      expect(blocked(h, "b")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated#Next occurrence without blockers]]
    it("starts the next occurrence of a repeating task without blockers", async () => {
      const h = await boot({ Work: "- [x] a ✅ 2026-12-04 ^a1\n- [ ] Report 📅 2026-12-05 🔁 every week [blockedBy::[[Work#^a1]]]" });
      await h.click(h.$(".qx-circle", h.row("Report"))!);
      expect(h.lines("Work")).toEqual([
        "- [x] a ✅ 2026-12-04 ^a1",
        "- [x] Report 📅 2026-12-05 🔁 every week [blockedBy::[[Work#^a1]]] ✅ 2026-12-05",
        "- [ ] Report 📅 2026-12-12 🔁 every week",
      ]);
    });

    // @tg: verifies:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated#Completed blocker stays linked]]
    it("leaves the links to a completed blocker, so reopening it blocks again", async () => {
      const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]" });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Work")[1]).toBe("- [ ] b [blockedBy::[[Work#^a1]]]");
      expect(blocked(h, "b")).toBe(false);
      await h.click(h.$(".qx-done-head")!);
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Work")[1]).toBe("- [ ] b [blockedBy::[[Work#^a1]]]");
      expect(blocked(h, "b")).toBe(true);
    });
  });
});

describe("blocked and waiting tasks on the boards", () => {
  describe("automatic postponing", () => {
    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Blocked task keeps its date]]
    it("leaves a blocked overdue task on its date", async () => {
      const h = await setup({ files: { Work: "- [ ] a ^a1\n- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]" } });
      expect(h.lines("Work")[1]).toBe("- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]");
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Unblocked task is postponed again]]
    it("postpones a task whose blocker is done, counting all the days", async () => {
      const h = await setup({ files: { Work: "- [x] a ✅ 2026-12-04 ^a1\n- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]" } });
      expect(h.lines("Work")[1]).toBe("- [ ] b 📅 2026-12-05 [postponed::2] [blockedBy::[[Work#^a1]]]");
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Waiting task keeps its date]]
    it("leaves a waiting overdue task on its date", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-03 [waiting::[[Alice]]] [since::2026-12-01]" } });
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-03 [waiting::[[Alice]]] [since::2026-12-01]"]);
    });
  });

  // @tg: verifies:: [[openspec:list-boards#Quick filters#Actionable filter]]
  it("shows only actionable tasks with the quick filter Actionable", async () => {
    const h = await boot({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]\n- [ ] c [waiting::[[Alice]]]\n- [x] d ✅ 2026-12-05" });
    await h.click(h.byText(".qx-filter-pill", "Actionable"));
    expect(h.titles(h.board)).toEqual(["a"]);
  });

  describe("actionable filter in the matrix", () => {
    const FILES = { Work: "- [ ] a ⏫ ^a1\n- [ ] b ⏫ [blockedBy::[[Work#^a1]]]\n- [ ] c ⏫ [waiting::[[Alice]]]\n- [ ] e ⏫ 📅 2026-12-09" };
    const quadrant = (h: Harness) => h.titles(h.$(".qx-quad-card.q2")!);

    // @tg: verifies:: [[openspec:matrix-board#Actionable filter in the matrix#Hide blocked and waiting tasks]]
    it("hides blocked and waiting tasks while Actionable is on", async () => {
      const h = await boot(FILES, { settings: { defaultSection: "quadrant" } });
      expect(quadrant(h)).toEqual(expect.arrayContaining(["a", "b", "c"]));
      await h.click(h.byText(".qx-filter-pill", "Actionable"));
      expect(quadrant(h).sort()).toEqual(["a", "e"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Actionable filter in the matrix#Together with a date pill]]
    it("combines with a date pill", async () => {
      const h = await boot({ Work: `${FILES.Work}\n- [ ] f ⏫ 📅 2026-12-05` }, { settings: { defaultSection: "quadrant" } });
      await h.click(h.byText(".qx-filter-pill", "Actionable"));
      await h.click(h.byText(".qx-filter-pill", "Today"));
      expect(quadrant(h)).toEqual(["f"]);
    });

    // @tg: verifies:: [[openspec:matrix-board#Actionable filter in the matrix#Reset turns it off]]
    it("counts as a matrix filter that Reset turns off", async () => {
      const h = await boot(FILES, { settings: { defaultSection: "quadrant" } });
      expect(h.queryByText("button", "Reset")).toBeNull();
      await h.click(h.byText(".qx-filter-pill", "Actionable"));
      expect(h.byText(".qx-filter-pill", "Actionable").classList).toContain("is-active");
      expect(text(h.$(".qx-quad-match-cnt"))).toMatch(/2/);
      await h.click(h.button("Reset"));
      expect(h.byText(".qx-filter-pill", "Actionable").classList).not.toContain("is-active");
      expect(quadrant(h)).toEqual(expect.arrayContaining(["a", "b", "c", "e"]));
    });
  });

  const STUCK = "- [ ] a 📅 2026-12-05 ^a1\n- [ ] b 📅 2026-12-05 [blockedBy::[[Work#^a1]]]\n- [ ] c 📅 2026-12-05 [waiting::[[Alice]]]";

  // @tg: verifies:: [[openspec:sidebar#Section counts#My day counts blocked and waiting tasks]]
  it("counts blocked and waiting tasks in the badge of My day, as today's card does", async () => {
    const h = await boot({ Work: `${STUCK}\n- [ ] d 📅 2026-12-05 [shelved::yes]\n- [ ] e #off 📅 2026-12-05` }, { settings: { defaultSection: "day", dayOffTag: "off" } });
    expect(text(h.railItem("My day").querySelector(".qx-rail-badge"))).toBe("3");
    expect(text(h.$(".qx-day-card.is-today .qx-col-count"))).toBe("3");
  });

  // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Blocked and waiting tasks are left out of the total]]
  // @tg: verifies:: [[openspec:task-dependencies#Actionable tasks]]
  it("leaves blocked and waiting tasks out of the total of the progress bar and the status bar", async () => {
    const h = await boot({ Work: `${STUCK}\n- [x] d 📅 2026-12-05 ✅ 2026-12-05` }, { settings: { defaultSection: "day" } });
    expect(text(h.$(".qx-day-progress-text"))).toBe("1/2 (50%)");
    expect(h.statusText).toBe("1/2 today");
  });

  // @tg: verifies:: [[openspec:planning-boards#Day progress bar#Only blocked and waiting tasks]]
  it("shows no progress bar while the day has only blocked and waiting tasks", async () => {
    const h = await boot({ Work: "- [ ] c 📅 2026-12-05 [waiting::[[Alice]]]" }, { settings: { defaultSection: "day" } });
    expect(h.$(".qx-day-progress")).toBeNull();
    expect(text(h.$(".qx-day-card.is-today .qx-col-count"))).toBe("1");
  });

  // @tg: verifies:: [[openspec:main-view#Sections#Sidebar groups]]
  it("lists Waiting for under Tasks", async () => {
    const h = await boot({ Work: "- [ ] a" });
    expect(h.railLabels(".qx-rail-item").slice(0, 6)).toEqual(["All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for"]);
  });
});
