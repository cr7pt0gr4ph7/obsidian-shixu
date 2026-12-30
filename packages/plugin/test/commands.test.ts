// @vitest-environment jsdom
// Availability of every command (openspec/specs/commands/spec.md, "Command availability" and the requirements of each
// command), against a view context over an in-memory store
import { describe, expect, it } from "vitest";
import { COMMANDS, commandAvailable, taskTarget } from "#obsidian-plugin/commands";
import type { Section } from "#obsidian-plugin/view/sections";
import { adjacentSection } from "#obsidian-plugin/view/sections";
import { makeContext } from "./view/context";

const TWO_LISTS = { Home: "- [ ] open\n  - [ ] sub\n- [x] done ✅ 2026-12-04\n- [ ] shelved [shelved::true]", Work: "- [ ] report" };

/** The commands available in a context set up as `opts` describes */
function availableIn(opts: { section?: Section; select?: string; batch?: string[]; lists?: Record<string, string>; undo?: boolean }) {
  const { ctx, store } = makeContext(opts.lists ?? TWO_LISTS);
  ctx.section = opts.section ?? "all";
  // The board shows every task: batch actions apply to the ticked tasks the board shows
  ctx.boardTaskIds = new Set(store.lists.flatMap((l) => l.tasks.flatMap((t) => [t.id, ...t.children.map((c) => c.id)])));
  const id = (title: string) => {
    const all = store.lists.flatMap((l) => l.tasks.flatMap((t) => [t, ...t.children]));
    return all.find((t) => t.title === title)!.id;
  };
  if (opts.select) ctx.selectedId = id(opts.select);
  if (opts.batch) {
    ctx.batchMode = true;
    for (const t of opts.batch) ctx.batchSelectionForEdit().add(id(t));
  }
  if (opts.undo) Object.defineProperty(store, "canUndo", { get: () => true });
  return new Set(COMMANDS.filter((c) => commandAvailable(c, ctx)).map((c) => c.id));
}

const ANYWHERE = ["open-unscheduled", "open-recurring", "open-memos", "open-waiting", "open-goals", "open-recently-deleted", "open-activity", "open-what-now", "search-tasks", "report-copy-weekly", "report-copy-monthly", "new-task-from-template", "open-template", "focus-pause", "focus-stop", "focus-last"];

describe("command availability", () => {
  it("offers the commands available everywhere without a view, and nothing else", () => {
    expect(COMMANDS.filter((c) => commandAvailable(c, null)).map((c) => c.id)).toEqual(ANYWHERE);
  });

  it.each([
    // section, view commands besides new task, next/previous section and sidebar
    ["all", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-switch-layout", "view-paste"]],
    ["single-list", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-switch-layout", "view-paste"]],
    ["matrix", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-paste"]],
    ["schedule", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-paste"]],
    ["unscheduled", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-paste"]],
    ["recurring", ["view-toggle-hide-completed", "view-toggle-batch-mode"]],
    ["day", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-switch-layout", "view-paste"]],
    ["week", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-switch-layout", "view-paste"]],
    ["month", ["view-toggle-batch-mode", "view-paste"]],
    ["waiting", ["view-toggle-hide-completed", "view-toggle-batch-mode", "view-paste"]],
    ["memos", []],
    ["goals", []],
    ["deleted", []],
    ["activity", []],
    ["stats", []],
  ] as [Section, string[]][])("in %s offers the view commands of its controls", (section, extra) => {
    const got = [...availableIn({ section })].filter((id) => id.startsWith("view-"));
    expect(got.sort()).toEqual(["view-new-task", "view-next-section", "view-previous-section", "view-toggle-sidebar", ...extra].sort());
  });

  it.each([
    [false, false],
    [true, true],
  ])("offers Undo last change when something can be undone: %s", (undo, expected) => {
    expect(availableIn({ undo }).has("view-undo")).toBe(expected);
  });

  const TASK = (ids: string[]) => ids.map((id) => `task-${id}`).sort();
  const ALWAYS = ["toggle-complete", "move-to-today", "move-to-tomorrow", "postpone-one-week", "toggle-important", "toggle-urgent", "delete", "open-in-file", "cut", "copy", "duplicate"];
  // A completed task can't move to a later day
  const DONE = ALWAYS.filter((id) => id !== "move-to-tomorrow" && id !== "postpone-one-week");
  // The keyboard moves: open tasks where Alt+↑/↓ move them, and the ticked tasks where they do
  const MOVES = ["move-up", "move-down"];
  const BATCH = ["toggle-complete", "move-to-today", "move-to-tomorrow", "postpone-one-week", "delete", "cut", "copy", "duplicate", ...MOVES];

  // Alt+← applies to every open subtask; Alt+→ needs the rows of a board, which this context has not (see
  // test/ui/keyboard-indent.test.ts)
  const SUB = [...MOVES, "unindent"];

  it.each([
    ["nothing selected", { select: undefined }, []],
    ["an open task in All", { select: "open" }, [...ALWAYS, ...MOVES, "mark-failed", "move-to-list"]],
    ["a completed task in All", { select: "done" }, [...DONE, "move-to-list"]],
    ["an open task in My day", { select: "open", section: "day" }, [...ALWAYS, ...MOVES, "mark-failed", "move-to-list", "toggle-shelved"]],
    ["a shelved task in My week", { select: "shelved", section: "week" }, [...ALWAYS, ...MOVES, "mark-failed", "move-to-list", "toggle-shelved"]],
    ["an open task in Recurring", { select: "open", section: "recurring" }, [...ALWAYS, "mark-failed", "move-to-list"]],
    ["an open task in Waiting for", { select: "open", section: "waiting" }, [...ALWAYS, "mark-failed", "move-to-list"]],
    ["an open task in Goals", { select: "open", section: "goals" }, [...ALWAYS, "mark-failed", "move-to-list"]],
    ["a subtask in My day", { select: "sub", section: "day" }, [...ALWAYS, ...SUB, "mark-failed", "move-to-list"]],
    ["a subtask in My month", { select: "sub", section: "month" }, [...ALWAYS, ...SUB, "mark-failed", "move-to-list"]],
    ["the only list's task", { select: "a", lists: { Inbox: "- [ ] a" } }, [...ALWAYS, ...MOVES, "mark-failed"]],
    ["two ticked tasks in All", { batch: ["open", "report"] }, [...BATCH, "move-to-list"]],
    ["two ticked tasks in My day", { batch: ["open", "report"], section: "day" }, [...BATCH, "toggle-shelved", "move-to-list"]],
    ["two ticked tasks in Schedule", { batch: ["open", "report"], section: "schedule" }, ["toggle-complete", "move-to-today", "move-to-tomorrow", "postpone-one-week", "delete", "cut", "copy", "duplicate", "move-to-list"]],
    ["a ticked subtask in My day", { batch: ["sub"], section: "day" }, [...BATCH, "unindent", "move-to-list"]],
    ["a ticked completed task in Schedule", { batch: ["done"], section: "schedule" }, ["toggle-complete", "move-to-today", "delete", "cut", "copy", "duplicate", "move-to-list"]],
    ["batch mode without ticked tasks, a task in the drawer", { batch: [], select: "open" }, []],
    ["a ticked task of the only list", { batch: ["a"], lists: { Inbox: "- [ ] a" } }, BATCH],
  ] as [string, Parameters<typeof availableIn>[0], string[]][])("with %s offers its task commands", (_what, opts, expected) => {
    const got = [...availableIn(opts)].filter((id) => id.startsWith("task-"));
    expect(got.sort()).toEqual(TASK(expected));
  });

  it("targets the ticked tasks in batch mode and the drawer's task otherwise", () => {
    const { ctx, store } = makeContext(TWO_LISTS);
    ctx.boardTaskIds = new Set(store.lists.flatMap((l) => l.tasks.map((t) => t.id)));
    expect(taskTarget(ctx)).toBeNull();
    const open = store.lists[0].tasks[0];
    ctx.selectedId = open.id;
    expect(taskTarget(ctx)).toMatchObject({ kind: "task", task: open });
    ctx.batchMode = true;
    expect(taskTarget(ctx)).toBeNull();
    ctx.batchSelectionForEdit().add(store.lists[1].tasks[0].id);
    expect(taskTarget(ctx)).toEqual({ kind: "batch", ids: [store.lists[1].tasks[0].id] });
  });
});

describe("adjacentSection", () => {
  it.each([
    ["all", 1, "matrix"],
    ["matrix", 1, "schedule"],
    ["month", 1, "stats"],
    ["stats", 1, "goals"],
    ["goals", 1, "all"],
    ["all", -1, "goals"],
    ["memos", 1, "day"],
    ["single-list", 1, "all"],
    ["single-list", -1, "goals"],
  ] as [Section, 1 | -1, Section][])("%s %i → %s", (from, delta, to) => {
    expect(adjacentSection(from, delta)).toBe(to);
  });
});
