// The commands the plugin adds to Obsidian besides "Open task panel", the section commands of the first version,
// "Quick add task" and "Copy daily report" (see main.ts): which ids they have, where each is available and what it does.
//
// Ids are stable: Obsidian stores hotkeys by `<plugin id>:<command id>`, and other plugins and scripts call commands by
// id. Prefixes: `open-*` opens a section, `view-*` acts on the active Quiet Tasks view, `task-*` on its selected task (or its
// batch selection), `report-*` copies a report. None has a default hotkey.
import type { App, Command } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { today } from "@quiet-tasks/utilities/dates";
import type { TaskStore } from "./store";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "./view/context.svelte";
import { copyMonthlyReport, copyWeeklyReport, focusSearch, hasBatchButton, hasHideCompletedToggle, setHideDone, toggleBatchMode, toggleBoardLayout } from "./view/header/actions";
import { MoveToListModal } from "./view/modals/listPicker";
import { adjacentSection, isHistorySection, type Section } from "./view/sections";
import {
  batchCanShelve,
  batchComplete,
  batchDelete,
  batchDuplicate,
  batchHasOpen,
  batchMoveToList,
  batchTasks,
  batchPostponeOneWeek,
  batchToggleShelved,
  batchToToday,
  batchToTomorrow,
  canShelve,
  daysFromToday,
  deleteTask,
  duplicateTask,
  markFailed,
  moveToDate,
  moveToDay,
  moveToList,
  openInFile,
  setShelved,
  toggleComplete,
  toggleFlag,
} from "#obsidian-plugin/view/task/actions";
import { batchSelection } from "#obsidian-plugin/view/task/batchSelect";
import { canPasteHere, copyToClipboard, pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
import { canIndent, canUnindent, indentSelection, unindentSelection } from "#obsidian-plugin/view/task/keyIndent";
import { boardMoves, keyMoveApplies, moveSelection } from "#obsidian-plugin/view/task/keyMove";
import { QxView } from "#obsidian-plugin/view/view";
import { openWhatNow } from "#obsidian-plugin/view/whatnow/screen";
import { AddTaskModal } from "#obsidian-plugin/view/modals/addTask";
import { pickTaskTemplate, pickTemplateToOpen } from "#obsidian-plugin/view/templates";
import type { FocusTimer } from "#obsidian-plugin/focus/timer";
import { hostSupports, type HostFeature } from "./hostFeatures";
import { isOpenStatus } from "./statuses";

/** What the commands need from the plugin */
export interface CommandHost {
  app: App;
  store: TaskStore;
  /** Load the task lists unless they are loaded already */
  ensureTasksLoaded(): Promise<void>;
  /** Open (or reveal) the Quiet Tasks view, make it the active tab and show `section`; resolves to the view */
  activate(section?: Section): Promise<QxView | null>;
  /** The plugin's focus timer */
  focus: FocusTimer;
}

/** What the task commands act on: the task in the detail drawer, the ticked tasks of batch mode, or nothing */
export type TaskTarget = { kind: "task"; task: TaskNode; list: ListInfo } | { kind: "batch"; ids: string[] } | null;

/**
 * The target of the task commands. In batch mode the ticked tasks (none: nothing, even with a task in the detail
 * drawer, or while their details are open: they may hold unsaved changes), otherwise the task shown in the detail drawer. Also for the later keyboard-move, indent and clipboard commands.
 */
// @tg: implements:: [[openspec:commands#Command availability]]
// @tg: implements:: [[decisions#Task commands act on the batch selection]]
export function taskTarget(ctx: QxViewContext): TaskTarget {
  if (ctx.batchDetail) return null;
  if (ctx.batchMode) {
    // The ticked tasks the batch actions apply to: those the board shows
    const ids = batchSelection(ctx);
    return ids.length ? { kind: "batch", ids } : null;
  }
  const id = ctx.targetId();
  const hit = id ? ctx.store.find(id) : null;
  return hit ? { kind: "task", task: hit.task, list: hit.list } : null;
}

/** A command available everywhere in Obsidian (while `available` says so) */
interface AnywhereCommand {
  scope: "anywhere";
  id: string;
  name: () => string;
  /** Without this feature of the host, there is no such command */
  needs?: HostFeature;
  available?(host: CommandHost): boolean;
  run(host: CommandHost): Promise<unknown> | unknown;
}

/** A command available while the Quiet Tasks view is the active tab (and `available` says so) */
interface ViewCommand {
  scope: "view";
  id: string;
  name: () => string;
  needs?: HostFeature;
  available?(ctx: QxViewContext): boolean;
  run(ctx: QxViewContext): Promise<unknown> | unknown;
}

/**
 * A command on the selected task (`single`) or the ticked tasks of batch mode (`batch`), available while the Quiet Tasks
 * view is the active tab, there is such a target and the form for it exists and is available
 */
interface TaskCommand {
  scope: "task";
  id: string;
  name: () => string;
  needs?: HostFeature;
  single: {
    available?(ctx: QxViewContext, task: TaskNode, list: ListInfo): boolean;
    run(ctx: QxViewContext, task: TaskNode, list: ListInfo): Promise<unknown> | unknown;
  };
  batch?: {
    available?(ctx: QxViewContext): boolean;
    run(ctx: QxViewContext): Promise<unknown> | unknown;
  };
}

export type CommandDef = AnywhereCommand | ViewCommand | TaskCommand;

/** Open the view on `section` */
const openSection = (id: string, name: () => string, section: Section): AnywhereCommand => ({
  scope: "anywhere",
  id,
  name,
  run: (host) => host.activate(section),
});

/** The picker of "Move selected task to list…": every list but `except`, in the order of the sidebar */
function pickList(ctx: QxViewContext, tasks: TaskNode[], except: ListInfo | null, onPick: (name: string) => unknown) {
  const lists = ctx.store.lists.filter((l) => l.name !== except?.name);
  new MoveToListModal(ctx.app, ctx.store, lists, tasks, (name) => void onPick(name)).open();
}

// @tg: implements:: [[openspec:commands#Commands and their ids]]
// @tg: implements:: [[decisions#Stable command ids with prefixes]]
export const COMMANDS: readonly CommandDef[] = [
  // ---------- Available everywhere ----------
  // @tg: implements:: [[openspec:main-view#Opening the view]]
  openSection("open-unscheduled", () => tr("command.openUnscheduled"), "unscheduled"),
  openSection("open-recurring", () => tr("command.openRecurring"), "recurring"),
  openSection("open-memos", () => tr("command.openMemos"), "memos"),
  openSection("open-waiting", () => tr("command.openWaiting"), "waiting"),
  openSection("open-goals", () => tr("command.openGoals"), "goals"),
  openSection("open-recently-deleted", () => tr("command.openRecentlyDeleted"), "deleted"),
  openSection("open-activity", () => tr("command.openActivity"), "activity"),
  {
    scope: "anywhere",
    id: "open-what-now",
    name: () => tr("command.whatNow"),
    // @tg: implements:: [[openspec:what-now#Opening What now]]
    async run(host) {
      const view = await host.activate();
      if (view) await openWhatNow(view.ctx);
    },
  },
  {
    scope: "anywhere",
    id: "search-tasks",
    name: () => tr("command.searchTasks"),
    // @tg: implements:: [[openspec:commands#Search tasks command]]
    async run(host) {
      const view = await host.activate();
      if (!view) return;
      // "Memos", "Goals", "Statistics", "Recently deleted" and "Activity" have no task search
      const s = view.ctx.section;
      if (s === "memos" || s === "goals" || s === "stats" || isHistorySection(s)) view.ctx.setSection("all");
      focusSearch(view.ctx);
    },
  },
  {
    scope: "anywhere",
    id: "report-copy-weekly",
    name: () => tr("command.copyWeeklyReport"),
    // @tg: implements:: [[openspec:commands#Report commands]]
    async run(host) {
      await host.ensureTasksLoaded();
      await copyWeeklyReport(host.store);
    },
  },
  {
    scope: "anywhere",
    id: "report-copy-monthly",
    name: () => tr("command.copyMonthlyReport"),
    // @tg: implements:: [[openspec:commands#Report commands]]
    async run(host) {
      await host.ensureTasksLoaded();
      // The current month, not the one "My month" shows, so that the command means the same everywhere
      const now = new Date();
      await copyMonthlyReport(host.store, now.getFullYear(), now.getMonth());
    },
  },
  {
    scope: "anywhere",
    id: "new-task-from-template",
    name: () => tr("command.newTaskFromTemplate"),
    // @tg: implements:: [[openspec:commands#New task from template command]]
    async run(host) {
      await host.ensureTasksLoaded();
      const store = host.store;
      await pickTaskTemplate(host.app, store, (template) =>
        new AddTaskModal(host.app, store, { defaultList: store.lastAddList, onDone: (l) => (store.lastAddList = l), template }).open()
      );
    },
  },
  {
    scope: "anywhere",
    id: "open-template",
    name: () => tr("command.openTemplate"),
    needs: "openNotes",
    // @tg: implements:: [[openspec:templates#Opening a template]]
    async run(host) {
      await host.ensureTasksLoaded();
      await pickTemplateToOpen(host.app, host.store);
    },
  },

  // ---------- While the Quiet Tasks view is the active tab ----------
  // @tg: implements:: [[openspec:commands#View commands]]
  { scope: "view", id: "view-new-task", name: () => tr("command.newTaskInSection"), run: (ctx) => ctx.openContextAddModal() },
  // @tg: implements:: [[openspec:commands#Section cycling]]
  { scope: "view", id: "view-next-section", name: () => tr("command.nextSection"), run: (ctx) => cycleSection(ctx, 1) },
  { scope: "view", id: "view-previous-section", name: () => tr("command.previousSection"), run: (ctx) => cycleSection(ctx, -1) },
  { scope: "view", id: "view-toggle-sidebar", name: () => tr("command.toggleSidebar"), run: (ctx) => toggleSidebar(ctx) },
  {
    scope: "view",
    id: "view-toggle-hide-completed",
    name: () => tr("command.toggleHideCompleted"),
    available: hasHideCompletedToggle,
    run: (ctx) => setHideDone(ctx, !ctx.hideDone()),
  },
  { scope: "view", id: "view-toggle-batch-mode", name: () => tr("command.toggleBatchMode"), available: hasBatchButton, run: toggleBatchMode },
  {
    scope: "view",
    id: "view-switch-layout",
    name: () => tr("command.switchLayout"),
    // "All" and a list switch between list and kanban, "My day" and "My week" between list and timeline
    // @tg: implements:: [[openspec:planning-boards#Planning board layouts]]
    // @tg: implements:: [[openspec:list-boards#Layout switch]]
    available: (ctx) => ctx.section === "all" || ctx.section === "single-list" || ctx.section === "day" || ctx.section === "week",
    run: toggleBoardLayout,
  },
  { scope: "view", id: "view-undo", name: () => tr("command.undo"), available: (ctx) => ctx.store.canUndo && !ctx.batchDetail, run: (ctx) => ctx.doUndo() },

  // ---------- On the selected task, or the ticked tasks ----------
  // @tg: implements:: [[openspec:commands#Selected task commands]]
  // @tg: implements:: [[openspec:commands#Task commands in batch mode]]
  {
    scope: "task",
    id: "task-toggle-complete",
    name: () => tr("command.toggleComplete"),
    single: { run: (ctx, t) => toggleComplete(ctx, t.id, "key") },
    batch: { run: batchComplete },
  },
  {
    scope: "task",
    id: "task-mark-failed",
    name: () => tr("command.markFailed"),
    single: { available: (_ctx, t) => isOpenStatus(t.status), run: (ctx, t) => markFailed(ctx, t.id, "key") },
  },
  {
    scope: "task",
    id: "task-move-to-today",
    name: () => tr("command.moveToToday"),
    single: { run: (ctx, t) => moveToDay(ctx, t, today(), "key") },
    batch: { run: batchToToday },
  },
  {
    scope: "task",
    id: "task-move-to-tomorrow",
    name: () => tr("command.moveToTomorrow"),
    single: { available: (_ctx, t) => isOpenStatus(t.status), run: (ctx, t) => moveToDate(ctx, t.id, daysFromToday(1), "key") },
    batch: { available: batchHasOpen, run: batchToTomorrow },
  },
  {
    scope: "task",
    id: "task-postpone-one-week",
    name: () => tr("command.postponeOneWeek"),
    single: { available: (_ctx, t) => isOpenStatus(t.status), run: (ctx, t) => moveToDate(ctx, t.id, daysFromToday(7), "key") },
    batch: { available: batchHasOpen, run: batchPostponeOneWeek },
  },
  {
    scope: "task",
    id: "task-toggle-shelved",
    name: () => tr("command.toggleShelved"),
    single: { available: canShelve, run: (ctx, t) => setShelved(ctx, t, !t.shelved, "key") },
    batch: { available: batchCanShelve, run: batchToggleShelved },
  },
  {
    scope: "task",
    id: "task-toggle-important",
    name: () => tr("command.toggleImportant"),
    single: { run: (ctx, t) => toggleFlag(ctx, t, "important") },
  },
  {
    scope: "task",
    id: "task-toggle-urgent",
    name: () => tr("command.toggleUrgent"),
    single: { run: (ctx, t) => toggleFlag(ctx, t, "urgent") },
  },
  {
    scope: "task",
    id: "task-move-to-list",
    name: () => tr("command.moveToList"),
    // @tg: implements:: [[openspec:commands#List picker]]
    single: {
      available: (ctx) => ctx.store.lists.length > 1,
      run: (ctx, t, list) => pickList(ctx, [t], list, (name) => moveToList(ctx, t.id, name, "key")),
    },
    batch: {
      available: (ctx) => ctx.store.lists.length > 1,
      run: (ctx) => pickList(ctx, batchTasks(ctx).map((h) => h.task), null, (name) => batchMoveToList(ctx, name)),
    },
  },
  {
    scope: "task",
    id: "task-duplicate",
    name: () => tr("command.duplicate"),
    single: { run: (ctx, t) => duplicateTask(ctx, t, "key") },
    batch: { run: batchDuplicate },
  },
  {
    scope: "task",
    id: "task-delete",
    name: () => tr("command.deleteTask"),
    single: { run: (ctx, t) => deleteTask(ctx, t, "key") },
    batch: { run: batchDelete },
  },
  {
    scope: "task",
    id: "task-open-in-file",
    name: () => tr("command.openInFile"),
    needs: "openNotes",
    single: { run: (ctx, t) => openInFile(ctx, t.id) },
  },

  // ---------- Keyboard moves and the clipboard ----------
  // @tg: implements:: [[openspec:commands#Clipboard and keyboard move commands]]
  {
    scope: "task",
    id: "task-move-up",
    name: () => tr("command.moveUp"),
    single: { available: keyMoveApplies, run: (ctx, t) => moveSelection(ctx, -1, { id: t.id }) },
    batch: { available: boardMoves, run: (ctx) => moveSelection(ctx, -1) },
  },
  {
    scope: "task",
    id: "task-move-down",
    name: () => tr("command.moveDown"),
    single: { available: keyMoveApplies, run: (ctx, t) => moveSelection(ctx, 1, { id: t.id }) },
    batch: { available: boardMoves, run: (ctx) => moveSelection(ctx, 1) },
  },
  {
    scope: "task",
    id: "task-indent",
    name: () => tr("command.indent"),
    single: { available: canIndent, run: (ctx) => indentSelection(ctx) },
    batch: { available: (ctx) => batchTasks(ctx).some((h) => canIndent(ctx, h.task)), run: indentSelection },
  },
  {
    scope: "task",
    id: "task-unindent",
    name: () => tr("command.unindent"),
    single: { available: canUnindent, run: (ctx) => unindentSelection(ctx) },
    batch: { available: (ctx) => batchTasks(ctx).some((h) => canUnindent(ctx, h.task)), run: unindentSelection },
  },
  {
    scope: "task",
    id: "task-cut",
    name: () => tr("command.cut"),
    single: { run: (ctx, t) => copyToClipboard(ctx, true, t.id) },
    batch: { run: (ctx) => copyToClipboard(ctx, true) },
  },
  {
    scope: "task",
    id: "task-copy",
    name: () => tr("command.copy"),
    single: { run: (ctx, t) => copyToClipboard(ctx, false, t.id) },
    batch: { run: (ctx) => copyToClipboard(ctx, false) },
  },
  { scope: "view", id: "view-paste", name: () => tr("command.paste"), available: (ctx) => canPasteHere(ctx) && !ctx.batchDetail, run: (ctx) => pasteFromClipboard(ctx) },

  // ---------- Focus timer ----------
  // The timer belongs to the plugin: pausing, stopping and starting on the last task work with the view closed too
  // @tg: implements:: [[openspec:focus-timer#Starting focus]] {confidence: partial}
  {
    scope: "task",
    id: "task-start-focus",
    name: () => tr("command.focusStart"),
    single: { available: (ctx, t) => !!ctx.focus && isOpenStatus(t.status) && ctx.focus.taskId !== t.id, run: (ctx, t) => ctx.focus?.start(t.id) },
  },
  // @tg: implements:: [[openspec:focus-timer#Pausing and stopping]] {confidence: partial}
  {
    scope: "anywhere",
    id: "focus-pause",
    name: () => tr("command.focusPause"),
    available: (host) => !!host.focus.session && !host.focus.state.away,
    run: (host) => host.focus.togglePause(),
  },
  {
    scope: "anywhere",
    id: "focus-stop",
    name: () => tr("command.focusStop"),
    available: (host) => host.focus.active && !host.focus.state.away,
    run: (host) => host.focus.stop(),
  },
  // @tg: implements:: [[openspec:focus-timer#Breaks]] {confidence: partial}
  {
    scope: "anywhere",
    id: "focus-last",
    name: () => tr("command.focusLast"),
    available: (host) => host.focus.canStartLast(),
    run: async (host) => {
      await host.ensureTasksLoaded();
      await host.focus.startLast();
    },
  },
];

/** Whether a view or task command is available in the view `ctx` (commands available everywhere always are) */
// @tg: implements:: [[openspec:commands#Command availability]]
// @tg: implements:: [[decisions#Commands are available only where they act]]
export function commandAvailable(def: CommandDef, ctx: QxViewContext | null): boolean {
  if (def.scope === "anywhere") return true;
  if (!ctx) return false;
  if (def.scope === "view") return def.available?.(ctx) ?? true;
  const target = taskTarget(ctx);
  if (!target) return false;
  if (target.kind === "batch") return !!def.batch && (def.batch.available?.(ctx) ?? true);
  return def.single.available?.(ctx, target.task, target.list) ?? true;
}

/**
 * Run a view or task command in the view `ctx` if it is available there. Task commands save the detail drawer's
 * pending edits first: a hotkey with modifiers also fires while one of its fields has the focus.
 */
export async function runInView(def: ViewCommand | TaskCommand, ctx: QxViewContext): Promise<void> {
  if (def.scope === "view") {
    if (commandAvailable(def, ctx)) await def.run(ctx);
    return;
  }
  await ctx.savePendingEdits();
  // Saving may have changed the task: check again
  const target = taskTarget(ctx);
  if (!target || !commandAvailable(def, ctx)) return;
  if (target.kind === "batch") await def.batch!.run(ctx);
  else await def.single.run(ctx, target.task, target.list);
}

/** Obsidian commands for the table: commands available everywhere get a callback, the others a check of the active view */
export function obsidianCommands(host: CommandHost): Command[] {
  return COMMANDS.filter((def) => !def.needs || hostSupports(def.needs)).map((def): Command => {
    const name = def.name();
    if (def.scope === "anywhere") {
      const available = def.available;
      if (!available) return { id: def.id, name, callback: () => void def.run(host) };
      return {
        id: def.id,
        name,
        checkCallback: (checking: boolean) => {
          if (!available(host)) return false;
          if (!checking) void def.run(host);
          return true;
        },
      };
    }
    return {
      id: def.id,
      name,
      checkCallback: (checking: boolean) => {
        const view = host.app.workspace.getActiveViewOfType(QxView);
        if (!view || !commandAvailable(def, view.ctx)) return false;
        if (!checking) void runInView(def, view.ctx);
        return true;
      },
    };
  });
}

/** "Next section" (`delta` 1) and "Previous section" (-1): the neighbour in the sidebar's order; pending edits are saved as when a section is chosen in the sidebar */
// @tg: implements:: [[openspec:commands#Section cycling]]
async function cycleSection(ctx: QxViewContext, delta: 1 | -1) {
  if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
  ctx.setSection(adjacentSection(ctx.section, delta));
}

/** "Toggle sidebar": hide or show the sidebar in the desktop layout; open or close the drawer in the phone layout */
// @tg: implements:: [[openspec:sidebar#Hiding the sidebar]]
async function toggleSidebar(ctx: QxViewContext) {
  if (ctx.railDrawer) ctx.mobileNavOpen = !ctx.mobileNavOpen;
  else await ctx.setSidebarHidden(!ctx.sidebarHidden());
}
