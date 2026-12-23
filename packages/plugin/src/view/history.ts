// Actions of "Recently deleted" and "Activity": restoring and removing kept tasks, reverting a logged change,
// opening a task from the log and clearing the log
import { Menu, MenuItem, Notice } from "obsidian";
import { tr } from "../i18n";
import { ConfirmModal } from "./modals/confirm";
import type { QxViewContext } from "./context.svelte";
import type { DeletedEntry } from "../features/history/deleted";
import { logRecords, type LogEntry, type LogTask } from "../features/history/log";
import { retentionDays } from "../features/history/file";
import { revertKind } from "../features/history/describe";

const t = tr as (key: string, options?: Record<string, unknown>) => string;

interface SubmenuCapableItem {
  setSubmenu?: () => Menu;
}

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
  menu.addItem((m) => {
    m.setTitle(t("deleted.restoreToList")).setIcon("folder-input");
    const sub = (m as SubmenuCapableItem).setSubmenu?.();
    if (sub) for (const l of ctx.store.lists) sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => void restoreDeleted(ctx, entry, l.name)));
  });
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(t("deleted.deleteForever")).setIcon("trash-2").onClick(() => purgeDeleted(ctx, entry)));
  if ("pageX" in ev) {
    ev.preventDefault();
    menu.showAtMouseEvent(ev);
  } else menu.showAtPosition(ev);
}

/** The empty message of "Recently deleted", naming the retention period */
export function deletedEmptyMessage(ctx: QxViewContext): string {
  const r = ctx.store.deleted.retention;
  if (r === "off") return t("deleted.emptyMessageOff");
  const days = retentionDays(r);
  return days === null ? t("deleted.emptyMessageForever") : t("deleted.emptyMessage", { count: days });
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
  if (kind === "delete-list" || kind === "add-list" || kind === "rename-list" || kind === "link-list-goals") {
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
  if (entry.kind === "purge" || entry.kind === "delete-list") return [];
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
