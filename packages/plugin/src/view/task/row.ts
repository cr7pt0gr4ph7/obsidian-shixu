// Task row helpers: the secondary info (meta) shown on the right of a row, and the row's context menu
import { Menu, Notice } from "obsidian";
import { diffDays, overdueDays, parseDate, today } from "@quiet-tasks/utilities/dates";
import { humanDate, humanRepeat, weekdayShort } from "@quiet-tasks/task-views/dateLabels";
import { tr } from "@quiet-tasks/i18n";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import type { TaskStatus } from "#obsidian-plugin/statuses";
import {
  batchCanShelve,
  batchComplete,
  batchDelete,
  batchDuplicate,
  batchEditDetails,
  batchFail,
  batchHasOpen,
  batchModifyTags,
  batchMoveToList,
  batchPostponeOneWeek,
  batchReopen,
  batchSetStatus,
  batchTasks,
  batchToggleShelved,
  batchTopLevel,
  batchToToday,
  batchToTomorrow,
  batchToYesterday,
  canShelve,
  daysFromToday,
  deleteTask,
  duplicateTask,
  markFailed,
  modifyTags,
  moveToDate,
  moveToDay,
  moveToList,
  openInFile,
  setShelved,
  toggleComplete,
} from "./actions";
import { isWaiting } from "@quiet-tasks/task-store/blockers/waiting";
import { samePerson } from "./waiting";
import { copyToClipboard } from "./clipboard";
import { MoveToListModal } from "#obsidian-plugin/view/modals/listPicker";
import { promptSaveTaskTemplate } from "#obsidian-plugin/view/templates";
import { menuShortcut, addSubmenu, showMenu } from "@quiet-tasks/ui-obsidian/menu";
import { taskTime, timeLabel } from "@quiet-tasks/utilities/duration";
import { isCompletedStatus, isDueStatus, isOpenStatus } from "#obsidian-plugin/statuses";
import { addStatusItems, setStatusOf } from "./statusMenu";
import { hostSupports } from "#obsidian-plugin/hostFeatures";

export interface TaskMeta {
  repeat: string | null;
  /** Date / span chip: its class and text */
  date: { cls: string; text: string } | null;
  /** Days postponed or overdue */
  postponed: number;
  /** The deadline mark of an open task with a deadline: its text, tooltip and highlight */
  deadline: { text: string; tip: string; state: "" | "warn" | "overdue" } | null;
  /** For completed and failed tasks: "Completed <date>" */
  completed: string | null;
  /** Spent time and estimate, with those of the subtasks (`1h30m / 2h`); `over` when more is spent than estimated */
  time: { text: string; over: boolean } | null;
}

/**
 * The deadline mark: "Due <relative date>", a warning from `warnDays` days before the deadline (0: never) or when the
 * task's date is after it, and "Overdue N days" once it has passed
 */
// @tg: implements:: [[openspec:task-rows#Deadline mark]]
// @tg: implements:: [[decisions#Deadline shown as a row mark only]]
export function deadlineMark(t: TaskNode, warnDays: number, now = today()): TaskMeta["deadline"] {
  if (!isOpenStatus(t.status) || !t.deadline) return null;
  const tip = tr("view.deadlineTip", { date: t.deadline });
  const left = diffDays(now, t.deadline);
  if (left < 0 && isDueStatus(t.status)) return { text: tr("view.deadlineOverdue", { count: -left }), tip, state: "overdue" };
  const warn = (warnDays > 0 && left <= warnDays) || (!!t.due && t.due > t.deadline);
  return { text: deadlineText(t.deadline, left, now), tip, state: warn ? "warn" : "" };
}

/** "Due today", "Due tomorrow", "Due Fri" within a week, else "Due 12/31 Thu" (with the year in another year) */
function deadlineText(deadline: string, left: number, now: string): string {
  if (left === 0) return tr("view.deadlineDueToday");
  if (left === 1) return tr("view.deadlineDueTomorrow");
  const d = parseDate(deadline)!;
  const md = d.getFullYear() === parseDate(now)?.getFullYear() ? `${d.getMonth() + 1}/${d.getDate()}` : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  const date = left < 7 ? weekdayShort(d.getDay()) : `${md} ${weekdayShort(d.getDay())}`;
  return tr("view.deadlineDue", { date });
}

/** Secondary info of a task row; `contextDate` is the day the row is shown for (multi-day tasks show "day n of m") */
// @tg: implements:: [[openspec:planning-boards#Multi-day progress badge]]
// @tg: implements:: [[openspec:task-rows#Row meta information]]
// @tg: implements:: [[openspec:task-rows#Meta of completed tasks]]
// @tg: implements:: [[openspec:task-rows#Time on rows]] {confidence: partial}
export function taskMeta(t: TaskNode, contextDate?: string, warnDays = 2): TaskMeta {
  const time = timeLabel(taskTime(t));
  if (!isOpenStatus(t.status)) {
    const d = parseDate(t.completedAt);
    const wd = d ? " " + weekdayShort(d.getDay()) : "";
    return {
      repeat: null,
      date: null,
      postponed: 0,
      deadline: null,
      completed: (isCompletedStatus(t.status) ? tr("view.completedPrefix") : tr("view.failedPrefix")) + (t.completedAt ? `${t.completedAt}${wd}` : ""),
      time,
    };
  }
  const clock = t.time ? ` ${t.time}` : "";
  // A task of the type Other is never overdue
  const isOverdue = isDueStatus(t.status) && overdueDays(t.due) > 0;
  let date: TaskMeta["date"] = null;
  if (t.startDate && t.due && t.startDate < t.due) {
    const totalDays = diffDays(t.startDate, t.due) + 1;
    const sObj = parseDate(t.startDate);
    const eObj = parseDate(t.due);
    const rangeTxt = sObj && eObj ? `${sObj.getMonth() + 1}/${sObj.getDate()}~${eObj.getMonth() + 1}/${eObj.getDate()}` : `${t.startDate}~${t.due}`;
    const dayIdx = contextDate && contextDate >= t.startDate && contextDate <= t.due ? diffDays(t.startDate, contextDate) + 1 : 0;
    const spanTxt = dayIdx > 0 ? tr("view.spanDayOf", { rangeTxt, dayIdx, totalDays }) : tr("view.spanTotalDays", { rangeTxt, totalDays });
    date = { cls: "qx-meta-span" + (isOverdue ? " is-overdue" : ""), text: spanTxt + clock };
  } else if (t.due) {
    date = { cls: "qx-meta-due" + (isOverdue ? " is-overdue" : ""), text: humanDate(t.due) + clock };
  } else if (t.startDate) {
    date = { cls: "qx-meta-span", text: tr("view.from", { date: humanDate(t.startDate) }) + clock };
  } else if (t.time) {
    date = { cls: "qx-meta-due", text: t.time };
  }
  return {
    repeat: t.repeat ? "↻ " + humanRepeat(t.repeat) : null,
    date,
    postponed: t.postponed || (isDueStatus(t.status) ? overdueDays(t.due) : 0),
    deadline: deadlineMark(t, warnDays),
    completed: null,
    time,
  };
}

/** The days of "Follow up", in the task menu and under the button of the details */
// @tg: implements:: [[openspec:waiting-for#Follow up and answer received]]
export function addFollowUpDays(ctx: TaskHost, menu: Menu, taskId: string) {
  for (const [label, days] of [
    [tr("common.today"), 0],
    [tr("common.tomorrow"), 1],
    [tr("view.nextWeek"), 7],
  ] as const) {
    menu.addItem((s) => s.setTitle(label).onClick(() => void ctx.store.followUp(taskId, daysFromToday(days))));
  }
}

// @tg: implements:: [[openspec:task-rows#Task menu]] {reviewed: "fp:86ce35113c23"}
// @tg: implements:: [[openspec:planning-boards#Shelving from My day and My week]] {reviewed: "fp:86ce35113c23"}
// @tg: implements:: [[openspec:focus-timer#Starting focus]] {confidence: partial}
/**
 * The menu of a task row. `shelf: false` leaves out "Move to shelf" / "Move out of shelf", e.g. for tasks listed under
 * "Matches in other views", which My day and My week don't show
 */
export function openTaskMenu(
  ctx: TaskHost,
  ev: MouseEvent | { x: number; y: number },
  t: TaskNode,
  list: ListInfo,
  { shelf = true }: { shelf?: boolean } = {}
) {
  const menu = ctx.batchMenu(t.id) ?? singleTaskMenu(ctx, t, list, shelf);
  showMenu(menu, ev);
}

function singleTaskMenu(ctx: TaskHost, t: TaskNode, list: ListInfo, shelf: boolean): Menu {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(isOpenStatus(t.status) ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => toggleComplete(ctx, t.id, "menu")));
  if (isOpenStatus(t.status)) {
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => markFailed(ctx, t.id, "menu")));
  }
  addStatusSubmenu(menu, t.status, (box) => void setStatusOf(ctx, [t.id], box, "menu"));
  // "Start focus" on open tasks, "Stop focus" on the task of the running session
  if (ctx.focus) {
    const focus = ctx.focus;
    if (focus.taskId === t.id && !focus.state.away) {
      menu.addItem((m) => m.setTitle(tr("focus.stopFocus")).setIcon("square").onClick(() => void focus.stop()));
    } else if (isOpenStatus(t.status)) {
      menu.addItem((m) => m.setTitle(tr("focus.startFocus")).setIcon("timer").onClick(() => void focus.start(t.id)));
    }
  }
  menu.addSeparator();
  // A completed or failed task moves to the day it was completed on, which is never a later day
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  const open = isOpenStatus(t.status);
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => moveToDay(ctx, t, today(), "menu")));
  if (open) menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => moveToDate(ctx, t.id, daysFromToday(1), "menu")));
  else menu.addItem((m) => m.setTitle(tr("view.moveToYesterday")).setIcon("sunset").onClick(() => moveToDay(ctx, t, daysFromToday(-1), "menu")));
  // In My day and My week, top-level tasks can be put on the shelf (the "Shelved tasks" card) and taken off it again
  if (shelf && canShelve(ctx, t, list)) {
    menu.addItem((m) =>
      m
        .setTitle(t.shelved ? tr("view.moveOutOfShelf") : tr("view.moveToShelf"))
        .setIcon(t.shelved ? "archive-restore" : "archive")
        .onClick(() => void setShelved(ctx, t, !t.shelved, "menu"))
    );
  }
  menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").setDisabled(!open).onClick(() => moveToDate(ctx, t.id, daysFromToday(7), "menu")));
  // Subtasks can be split off into a new top-level task right below their task
  if (!list.tasks.includes(t) && ctx.store.parentOf(t.id)) {
    menu.addItem((m) => m.setTitle(tr("view.moveToNewTask")).setIcon("list-plus").onClick(() => void ctx.moveToNewTask(t.id)));
    // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
    menu.addItem((m) =>
      m
        .setTitle(tr("links.convertToLink"))
        .setIcon("link-interlocked")
        .setDisabled(ctx.store.linkForSubtask(t.id) === null)
        .onClick(async () => {
          if (!(await ctx.store.convertToLink(t.id))) new Notice(tr("links.duplicate"));
        })
    );
  }

  menu.addSeparator();
  addModifyTags(menu, () => modifyTags(ctx, t, "menu"));
  const others = ctx.store.lists.filter((l) => l.name !== list.name);
  addMoveToList(ctx, menu, others, [t], (name) => void moveToList(ctx, t.id, name, "menu"));
  // @tg: implements:: [[openspec:task-operations#Duplicating tasks]]
  menu.addItem((m) => m.setTitle(tr("view.duplicate")).setIcon("copy-plus").onClick(() => void duplicateTask(ctx, t, "menu")));

  // @tg: implements:: [[openspec:templates#Saving a task as a template]]
  menu.addItem((m) => m.setTitle(tr("templates.saveAsTemplate")).setIcon("layout-template").onClick(() => promptSaveTaskTemplate(ctx.app, ctx.store, t)));

  menu.addSeparator();
  // @tg: implements:: [[openspec:waiting-for#Follow up and answer received]]
  if (isOpenStatus(t.status) && isWaiting(t)) {
    addSubmenu(menu, (m) => m.setTitle(tr("view.followUp")).setIcon("calendar-clock"), (sub) => addFollowUpDays(ctx, sub, t.id));
    menu.addItem((m) => m.setTitle(tr("view.answerReceived")).setIcon("message-circle-reply").onClick(() => void ctx.store.answerReceived(t.id)));
    menu.addSeparator();
  }
  menu.addItem((m) => m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => ctx.selectTask(t.id)));
  if (hostSupports("openNotes")) menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => void openInFile(ctx, t.id)));
  menu.addItem((m) => m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(() => deleteTask(ctx, t, "menu")));
  return menu;
}

/** "Modify tags…", which opens the tags of the task or the selection in a dialog */
function addModifyTags(menu: Menu, open: () => void) {
  menu.addItem((m) => m.setTitle(tr("view.modifyTags")).setIcon("tags").onClick(open));
}

/** "Move to list…", which opens the list picker with `lists`; nothing without a list to move to */
// @tg: implements:: [[decisions#List picker instead of a submenu]]
function addMoveToList(ctx: TaskHost, menu: Menu, lists: ListInfo[], tasks: TaskNode[], move: (name: string) => void) {
  if (!lists.length) return;
  menu.addItem((m) => m.setTitle(tr("view.moveToList")).setIcon("folder-input").onClick(() => new MoveToListModal(ctx.app, ctx.store, lists, tasks, move).open()));
}

/** "Status" with the status menu as its submenu; `current` is checked, `pick` gets the chosen box */
// @tg: implements:: [[openspec:task-statuses#Status menu]]
function addStatusSubmenu(menu: Menu, current: TaskStatus | null, pick: (box: TaskStatus) => void) {
  addSubmenu(menu, (m) => m.setTitle(tr("statuses.menu")).setIcon("circle-dot"), (sub) => addStatusItems(sub, current, pick));
}

/**
 * Task menu of a row that is part of the batch selection, also opened by the batch bar's `⋯`: every action applies to all
 * selected tasks, like the bar's buttons; "Edit details" opens the batch details dialog. "Open
 * file" is for a single task and left out, and goals are edited in the details.
 */
// @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]] {reviewed: "fp:bb1412c7dc0c"}
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]] {reviewed: "fp:bb1412c7dc0c"}
export function batchTaskMenu(ctx: QxViewContext): Menu {
  const menu = new Menu();
  const tasks = batchTasks(ctx);
  const open = batchHasOpen(ctx);

  if (open) {
    menu.addItem((m) => m.setTitle(tr("view.markComplete")).setIcon("check").onClick(() => void batchComplete(ctx)));
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => void batchFail(ctx)));
  }
  if (tasks.some((h) => !isOpenStatus(h.task.status))) {
    menu.addItem((m) => m.setTitle(tr("common.reopen")).setIcon("rotate-ccw").onClick(() => void batchReopen(ctx)));
  }
  addStatusSubmenu(menu, null, (box) => void batchSetStatus(ctx, box));
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => void batchToToday(ctx)));
  // Without an open task in the selection the entries are those of a completed task
  if (open) menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => void batchToTomorrow(ctx)));
  else menu.addItem((m) => m.setTitle(tr("view.moveToYesterday")).setIcon("sunset").onClick(() => void batchToYesterday(ctx)));
  // Only top-level tasks can be shelved: selected subtasks neither get the item nor count for it
  if (batchCanShelve(ctx)) {
    const allShelved = batchTopLevel(ctx).every((h) => h.task.shelved);
    menu.addItem((m) =>
      m
        .setTitle(allShelved ? tr("view.moveOutOfShelf") : tr("view.moveToShelf"))
        .setIcon(allShelved ? "archive-restore" : "archive")
        .onClick(() => void batchToggleShelved(ctx))
    );
  }
  menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").setDisabled(!open).onClick(() => void batchPostponeOneWeek(ctx)));

  // Lists that hold every selected task are left out: moving there would change nothing
  const targets = ctx.store.lists.filter((l) => !tasks.every((h) => h.list === l));
  menu.addSeparator();
  addModifyTags(menu, () => batchModifyTags(ctx));
  addMoveToList(ctx, menu, targets, tasks.map((h) => h.task), (name) => void batchMoveToList(ctx, name));
  menu.addItem((m) => m.setTitle(tr("view.duplicate")).setIcon("copy-plus").onClick(() => void batchDuplicate(ctx)));

  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => void batchEditDetails(ctx)));
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.cut"), "Mod+X")).setIcon("scissors").onClick(() => void copyToClipboard(ctx, true)));
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.copy"), "Mod+C")).setIcon("copy").onClick(() => void copyToClipboard(ctx, false)));
  menu.addItem((m) => m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(() => void batchDelete(ctx)));
  return menu;
}

/** Let the task `id` wait for the person `entry` too, unless it waits for them already */
export async function addPerson(ctx: TaskHost, id: string, entry: string) {
  const hit = ctx.store.find(id);
  if (!hit) return;
  await ctx.store.addWaiting(id, entry, (a, b) => samePerson(ctx, hit.list, a, b));
}
