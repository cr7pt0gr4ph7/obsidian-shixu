// Actions of "Recently deleted" and "Activity": restoring and removing kept tasks, reverting a logged change,
// opening a task from the log and clearing the log
import { Menu, Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";
import { hintEvents } from "#obsidian-plugin/features/hints/index";
import type { QxViewContext } from "./context.svelte";
import type { HistorySection } from "./sections";
import type { DeletedEntry } from "@quiet-tasks/task-store/history/deleted";
import { logRecords, type LogEntry, type LogTask } from "@quiet-tasks/task-store/history/log";
import { retentionDays } from "@quiet-tasks/task-store/history/file";
import { revertKind } from "@quiet-tasks/task-store/history/describe";
import { addSubmenu, showMenu } from "@quiet-tasks/ui-obsidian/menu";

const t = tr as (key: string, options?: Record<string, unknown>) => string;

/** Restore a kept task to its list (or `listName`) and say where it went */
// @tg: implements:: [[openspec:recently-deleted#Restoring a deleted task]]
export async function restoreDeleted(ctx: QxViewContext, entry: DeletedEntry, listName?: string) {
  const done = await ctx.store.restoreDeleted(entry, listName);
  if (done) new Notice(t(done.created ? "deleted.restoredToNewList" : "deleted.restoredTo", { list: done.list }));
  await ctx.loadHistory();
}

/** "Delete forever" (one entry) or "Empty" (null: all), after a confirmation dialog that names the number of tasks */
// @tg: implements:: [[openspec:recently-deleted#Removing deleted tasks for good]]
export function purgeDeleted(ctx: QxViewContext, entry: DeletedEntry | null) {
  const count = entry ? 1 : ctx.deletedEntries.length;
  new ConfirmModal(ctx.app, {
    title: t("deleted.confirmTitle"),
    message: `${t("deleted.confirmRemove", { count })} ${t("deleted.confirmRemoveDesc")}`,
    confirmText: entry ? t("deleted.deleteForever") : t("deleted.empty"),
    danger: true,
    onConfirm: async () => {
      const removed = await ctx.store.purgeDeleted(entry ? [entry] : null);
      new Notice(t("deleted.removed", { count: entry ? removed : count }));
      await ctx.loadHistory();
    },
  }).open();
}

/** The context menu of a row of "Recently deleted" */
export function openDeletedMenu(ctx: QxViewContext, entry: DeletedEntry, ev: MouseEvent | { x: number; y: number }) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(t("deleted.restore")).setIcon("undo-2").onClick(() => void restoreDeleted(ctx, entry)));
  addSubmenu(menu, (m) => m.setTitle(t("deleted.restoreToList")).setIcon("folder-input"), (sub) => {
    for (const l of ctx.store.lists) sub.addItem((s) => s.setTitle(l.name).onClick(() => void restoreDeleted(ctx, entry, l.name)));
  });
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(t("deleted.deleteForever")).setIcon("trash-2").onClick(() => purgeDeleted(ctx, entry)));
  if ("pageX" in ev) ev.preventDefault();
  showMenu(menu, ev);
}

/** The empty message of "Recently deleted", naming the retention period */
export function deletedEmptyMessage(ctx: QxViewContext): string {
  const r = ctx.store.deleted.retention;
  if (r === "off") return t("deleted.emptyMessageOff");
  const days = retentionDays(r);
  return days === null ? t("deleted.emptyMessageForever") : t("deleted.emptyMessage", { count: days });
}

/** The tooltip of a view in the switch of "Activity"; the one of "Recently deleted" names the retention period */
// @tg: implements:: [[openspec:activity-log#Views of Activity]]
export function historyViewTooltip(ctx: QxViewContext, view: HistorySection): string {
  if (view === "activity") return t("activity.changesTooltip");
  // The setting is not reactive: read it again on every render, as the board does
  void ctx.rev;
  const r = ctx.store.deleted.retention;
  if (r === "off") return t("deleted.viewTooltipOff");
  const days = retentionDays(r);
  return days === null ? t("deleted.viewTooltipForever") : t("deleted.viewTooltip", { count: days });
}

/** "Revert" of a log entry of the day `day`; for automatic postponing, after turning off the setting in a dialog */
// @tg: implements:: [[openspec:activity-log#Reverting a logged change]]
// @tg: implements:: [[openspec:activity-log#Reverting automatic postponing]]
export function revertLogEntry(ctx: QxViewContext, entry: LogEntry, day: string) {
  const run = async () => {
    const { reverted, missed } = await ctx.store.revertEntry(entry, day);
    if (!reverted) new Notice(t("activity.revertNone", { count: missed }));
    else if (missed) new Notice(t("activity.revertPartly", { count: reverted, missed }));
    else new Notice(t("activity.revertDone", { count: reverted }));
    await ctx.loadHistory();
  };
  if (entry.kind !== "autopostpone") {
    void run();
    return;
  }
  new ConfirmModal(ctx.app, {
    title: t("activity.autoPostponeTitle"),
    message: t("activity.autoPostponeMessage"),
    confirmText: t("activity.autoPostponeConfirm"),
    onConfirm: async () => {
      ctx.store.getSettings().autoPostpone = false;
      hintEvents.trigger("autoPostpone.changed", { on: false });
      await ctx.saveSettings();
      await run();
    },
  }).open();
}

/** Whether a log entry offers "Revert" */
export function canRevert(entry: LogEntry): boolean {
  return revertKind(entry) !== null;
}

/**
 * Click on a task's title in an entry: open it in the detail drawer if the entry's list (for a move: the target
 * list) holds a task with that title; "Recently deleted" for a deleted task; the list for a created or renamed list
 */
// @tg: implements:: [[openspec:activity-log#Opening a task from the log]]
export function openFromLog(ctx: QxViewContext, entry: LogEntry, rec: LogTask) {
  const kind = entry.kind === "undo" || entry.kind === "revert" ? (entry.fields.of ?? entry.kind) : entry.kind;
  if (kind === "delete" && entry.kind === "delete") {
    ctx.setSection("deleted");
    return;
  }
  if (kind === "delete-list" && entry.kind === "undo") {
    // Undone, the list is back, perhaps under another name
    rec = { ...rec, title: entry.fields.list ?? rec.title };
  }
  // A list of a deleted folder that came back under another name
  if (kind === "delete-folder") rec = { ...rec, title: rec.fields.list ?? rec.title };
  if (kind === "delete-list" || kind === "delete-folder" || kind === "add-list" || kind === "rename-list" || kind === "link-list-goals") {
    if (!ctx.store.list(rec.title)) {
      new Notice(t("activity.listNotFound", { title: rec.title }));
      return;
    }
    ctx.activeListName = rec.title;
    ctx.setSection("single-list");
    return;
  }
  const listName = kind === "move" ? rec.fields.to : rec.fields.list;
  const list = listName ? ctx.store.list(listName) : undefined;
  let id: string | null = null;
  if (list) {
    const walk = (tasks: typeof list.tasks) => {
      for (const task of tasks) {
        if (id) return;
        if (task.title === rec.title) id = task.id;
        else walk(task.children);
      }
    };
    walk(list.tasks);
  }
  if (!id) {
    new Notice(t("activity.notFound", { title: rec.title }));
    return;
  }
  ctx.selectedId = id;
}

/** The records of an entry whose titles can be clicked */
export function openableRecords(entry: LogEntry): LogTask[] {
  if (entry.kind === "purge" || entry.kind === "delete-list" || entry.kind === "rename-folder" || entry.kind === "delete-folder") return [];
  // Undone: its title is the folder, which can't be opened
  if (entry.fields.of === "delete-folder" && !entry.tasks.length) return [];
  return logRecords(entry);
}

/** "Clear log", after a confirmation dialog */
// @tg: implements:: [[openspec:activity-log#Clearing the log]]
export function clearLog(ctx: QxViewContext) {
  new ConfirmModal(ctx.app, {
    title: t("activity.confirmClearTitle"),
    message: t("activity.confirmClear"),
    confirmText: t("activity.clearLog"),
    danger: true,
    onConfirm: async () => {
      await ctx.store.activity.clear();
      new Notice(t("activity.cleared"));
      await ctx.loadHistory();
    },
  }).open();
}

/** Whether the log holds an entry (for "Clear log") */
export function logHasEntries(ctx: QxViewContext): boolean {
  return ctx.logDays.some((d) => d.lines.some((l) => l.kind === "entry"));
}
