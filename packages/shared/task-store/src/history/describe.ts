// Translating activity log entries: the sentence the "Activity" section shows, the short phrase of an undo label
// ("complete "a""), and which entries "Revert" can set back
import { tr } from "@quiet-tasks/i18n";
import { logRecords, type LogEntry } from "./log";
import { completedBox, failedBox, isCompletedStatus, isFailedStatus, openBox } from "@quiet-tasks/task-parser/statuses";
import { listTitle } from "#task-store/lists/folders";
import { boxLabel } from "#task-store/statusLabels";

/** What "Revert" sets back for an entry, or null if it cannot revert it */
export type RevertKind = "date" | "status" | "list";

const DATE_KINDS = new Set(["reschedule", "postpone-overdue", "autopostpone"]);
const STATUS_KINDS = new Set(["complete", "fail", "reopen", "set-status"]);

// @tg: implements:: [[openspec:activity-log#Reverting a logged change]]
export function revertKind(e: LogEntry): RevertKind | null {
  const records = logRecords(e);
  if (!records.length || !records.every((r) => r.fields.from !== undefined && r.fields.to !== undefined)) return null;
  if (DATE_KINDS.has(e.kind)) return "date";
  // A repeating task that got its next occurrence cannot be reopened by "Revert"
  if (STATUS_KINDS.has(e.kind)) return records.some((r) => !r.fields.next) ? "status" : null;
  if (e.kind === "move") return "list";
  return null;
}

/** The number of tasks an entry is about */
export function entryCount(e: LogEntry): number {
  return e.count ?? (e.tasks.length || 1);
}

/** Kinds whose phrase and sentence need the title only (`undo.addBlocker`, `activity.addBlocker`) */
const TITLE_KINDS = new Set(["add-blocker", "remove-blocker", "waiting", "answer-received", "follow-up", "add-link", "remove-link", "convert-to-link", "convert-to-subtask", "pin", "record-focus"]);
const camel = (kind: string) => kind.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

const t = tr as unknown as (key: string, options?: Record<string, unknown>) => string;

/**
 * The phrase of an undo label for a change of the kind `kind` (`complete "a"`, `move 3 tasks to "Work"`), from the
 * entry's title or number and fields
 */
export function phraseOf(kind: string, title: string | null, count: number | null, fields: Record<string, string>): string {
  const n = count ?? 1;
  const one = title !== null;
  switch (kind) {
    case "add":
      return t("undo.add", { title });
    case "edit":
      return one ? t("undo.edit", { title }) : t("undo.editTasks", { count: n });
    case "paste":
      return one ? t("undo.paste", { title }) : t("undo.pasteTasks", { count: n });
    case "duplicate":
      return one ? t("undo.duplicate", { title }) : t("undo.duplicateTasks", { count: n });
    case "complete":
      return one ? t("undo.complete", { title }) : t("undo.completeTasks", { count: n });
    case "fail":
      return one ? t("undo.markFailed", { title }) : t("undo.failTasks", { count: n });
    case "reopen":
      return one ? t("undo.reopen", { title }) : t("undo.reopenTasks", { count: n });
    case "set-status":
      return one ? t("undo.setStatus", { title, status: statusText(fields.to) }) : t("undo.setStatusTasks", { count: n, status: statusText(fields.to) });
    case "reschedule":
      return one ? t("undo.reschedule", { title }) : t("undo.rescheduleTasks", { count: n });
    case "move":
      return one ? t("undo.move", { title, targetName: fields.to }) : t("undo.moveTasks", { count: n, targetName: fields.to });
    case "reorder":
      return one ? t("undo.reorder", { title }) : t("undo.reorderTasks", { count: n });
    case "reset-order":
      return t("undo.resetOrder", { count: n });
    case "shelve":
      return one ? t("undo.shelve", { title }) : t("undo.shelveTasks", { count: n });
    case "unshelve":
      return one ? t("undo.unshelve", { title }) : t("undo.unshelveTasks", { count: n });
    case "delete":
      return one ? t("undo.delete", { title }) : t("undo.deleteTasks", { count: n });
    case "delete-list":
      // `list`: the name an undone deletion brought it back under, when another list had its name by then
      return fields.list ? t("undo.deleteListBackAs", { title, name: fields.list }) : t("undo.deleteList", { title });
    case "delete-folder":
      // `list`: the lists an undone deletion brought back under another name
      return fields.list ? t("undo.deleteFolderBackAs", { title, names: fields.list }) : t("undo.deleteFolder", { title });
    case "move-subtask":
      return one ? t("undo.moveSubtask", { title, parent: fields.parent }) : t("undo.moveSubtasks", { count: n, parent: fields.parent });
    case "move-to-new-task":
      return t("undo.moveToNewTask", { title });
    case "postpone-overdue":
      return t("undo.postponeOverdue");
    case "autopostpone":
      return t("undo.autoPostpone", { count: n });
    case "restore":
      return t("undo.restore", { title });
    case "link-goal":
      return t("undo.linkGoalTasks", { count: n, name: fields.goal });
    case "link-list-goals":
      return t("undo.linkListGoals", { list: title });
    case "fit-my-day":
      return t("undo.fitMyDay", { count: n });
    default:
      if (one && TITLE_KINDS.has(kind)) return t(`undo.${camel(kind)}`, { title });
      return one ? `${kind} "${title}"` : `${kind} ${n}`;
  }
}

/** The sentence the "Activity" section shows for an entry, in the interface language */
// @tg: implements:: [[openspec:activity-log#Activity section]]
export function describeEntry(e: LogEntry): string {
  const title = e.title;
  const count = entryCount(e);
  const one = title !== null && !e.tasks.length;
  const f = e.fields;
  switch (e.kind) {
    case "undo":
      return t("activity.undone", { label: phraseOf(f.of ?? "", title, e.count, f) });
    case "revert":
      return t("activity.reverted", { label: phraseOf(f.of ?? "", title, e.count, f) });
    case "autopostpone":
      return t("activity.autopostpone", { count });
    case "postpone-overdue":
      return t("activity.postponeOverdue", { count });
    case "purge":
      return t("activity.purge", { count });
    case "add-list":
      return t("activity.addList", { title });
    case "rename-list":
      return t("activity.renameList", { title, from: f.from });
    case "rename-folder": {
      // Moved: it has its name, but in another folder
      const folder = title?.split("/").slice(0, -1).join("/") ?? "";
      if (title === null || !f.from || listTitle(f.from) !== listTitle(title)) return t("activity.renameFolder", { title, from: f.from });
      return folder ? t("activity.moveFolder", { from: f.from, folder }) : t("activity.moveFolderToTop", { from: f.from });
    }
    case "delete-list":
      return t("activity.deleteList", { title, count: Number(f.tasks ?? 0) });
    case "delete-folder":
      return t("activity.deleteFolder", { title, count: Number(f.lists ?? 0) });
    case "restore":
      return t("activity.restore", { title, list: f.list });
    case "move":
      return one ? t("activity.move", { title, to: f.to }) : t("activity.moveTasks", { count, to: f.to });
    case "reschedule":
      return one ? t("activity.reschedule", { title }) : t("activity.rescheduleTasks", { count, to: f.to });
    case "move-subtask":
      return one ? t("activity.moveSubtask", { title, parent: f.parent }) : t("activity.moveSubtaskTasks", { count, parent: f.parent });
    case "reset-order":
      return t("activity.resetOrder", { count });
    case "link-goal":
      return t("activity.linkGoal", { count, goal: f.goal });
    case "link-list-goals":
      return t("activity.linkListGoals", { title });
    case "fit-my-day":
      return t("activity.fitMyDay", { count });
    case "set-status":
      return one ? t("activity.setStatus", { title, status: statusText(f.to) }) : t("activity.setStatusTasks", { count, status: statusText(f.to) });
    case "add":
    case "edit":
    case "paste":
    case "duplicate":
    case "complete":
    case "fail":
    case "reopen":
    case "reorder":
    case "shelve":
    case "unshelve":
    case "delete":
    case "move-to-new-task": {
      const key = camel(e.kind);
      return one ? t(`activity.${key}`, { title }) : t(`activity.${key}Tasks`, { count });
    }
    default:
      if (one && TITLE_KINDS.has(e.kind)) return t(`activity.${camel(e.kind)}`, { title });
      return one ? `${e.kind} "${title}"` : `${e.kind} (${count})`;
  }
}

/** The status word the log uses for a task's box: `done`, `failed`, `open`, or `box:/` for any other box */
export function statusWord(s: string): string {
  if (isCompletedStatus(s)) return "done";
  if (isFailedStatus(s)) return "failed";
  return s === openBox() ? "open" : `box:${s}`;
}

/** The box of a status word of the log */
export function statusOfWord(w: string): string {
  if (w.startsWith("box:") && w.length > 4) return w.slice(4);
  return w === "done" ? completedBox() : w === "failed" ? failedBox() : openBox();
}

/** How a status word of the log reads: the label of its status */
function statusText(w: string | undefined): string {
  if (!w) return "";
  return w.startsWith("box:") ? boxLabel(w.slice(4)) : t(`activity.status.${w}`);
}

/** How a task's values before and after a change read in an expanded entry, e.g. `2026-12-18 → 2026-12-20` */
export function changeText(kind: string, fields: Record<string, string>): string {
  if (!DATE_KINDS.has(kind) && !STATUS_KINDS.has(kind) && kind !== "move") return "";
  const from = fields.from;
  const to = fields.to;
  if (from === undefined && to === undefined) return "";
  const word = (v: string | undefined) => {
    if (v === undefined) return "";
    if (STATUS_KINDS.has(kind)) return statusText(v);
    if (v === "none") return t("activity.noDate");
    return v;
  };
  if (kind === "move" && from !== undefined && to === undefined) return t("activity.fromList", { list: from });
  return `${word(from)} → ${word(to)}`;
}
