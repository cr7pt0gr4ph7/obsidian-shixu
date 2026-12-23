// Task row helpers: the secondary info (meta) shown on the right of a row, and the row's context menu
import { Menu, MenuItem, Notice } from "obsidian";
import { diffDays, humanDate, humanRepeat, overdueDays, parseDate, today, weekdayShort } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import type { QxViewContext } from "../context.svelte";
import type { TaskHost } from "../host.svelte";
import {
  batchCanShelve,
  batchComplete,
  batchDelete,
  batchFail,
  batchHasOpen,
  batchMoveToList,
  batchPostponeOneWeek,
  batchReopen,
  batchTasks,
  batchToggleShelved,
  batchTopLevel,
  batchToToday,
  batchToTomorrow,
  batchToYesterday,
  canShelve,
  daysFromToday,
  deleteTask,
  markFailed,
  moveToDate,
  moveToDay,
  moveToList,
  openInFile,
  setShelved,
  toggleComplete,
} from "./actions";
import { isWaiting } from "../../dependencies";
import { BlockedByModal, WaitingForModal } from "../modals/dependencies";
import { samePerson } from "./waiting";
import { canPasteHere, copyToClipboard, pasteFromClipboard } from "./clipboard";
import { menuMoves, moveSelection } from "./keyMove";
import { menuShortcut } from "../widgets";
import { TextPromptModal } from "../modals/prompt";
import { taskTime, timeLabel } from "../../duration";

interface SubmenuCapableItem {
  setSubmenu?: () => Menu;
}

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
  if (t.status !== " " || !t.deadline) return null;
  const tip = tr("view.deadlineTip", { date: t.deadline });
  const left = diffDays(now, t.deadline);
  if (left < 0) return { text: tr("view.deadlineOverdue", { count: -left }), tip, state: "overdue" };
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
  if (t.status !== " ") {
    const d = parseDate(t.completedAt);
    const wd = d ? " " + weekdayShort(d.getDay()) : "";
    return {
      repeat: null,
      date: null,
      postponed: 0,
      deadline: null,
      completed: (t.status === "x" ? tr("view.completedPrefix") : tr("view.failedPrefix")) + (t.completedAt ? `${t.completedAt}${wd}` : ""),
      time,
    };
  }
  const clock = t.time ? ` ${t.time}` : "";
  const isOverdue = overdueDays(t.due) > 0;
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
    postponed: t.postponed || overdueDays(t.due),
    deadline: deadlineMark(t, warnDays),
    completed: null,
    time,
  };
}

// @tg: implements:: [[openspec:task-rows#Task menu]] {reviewed: "fp:86ce35113c23"}
// @tg: implements:: [[openspec:planning-boards#Shelving from My day and My week]] {reviewed: "fp:86ce35113c23"}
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

// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]] {reviewed: "fp:86ce35113c23"}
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
  if ("pageX" in ev) menu.showAtMouseEvent(ev);
  else menu.showAtPosition(ev);
}

function singleTaskMenu(ctx: TaskHost, t: TaskNode, list: ListInfo, shelf: boolean): Menu {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(t.status === " " ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => toggleComplete(ctx, t.id, "menu")));
  if (t.status === " ") {
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => markFailed(ctx, t.id, "menu")));
  }
  // "Start focus" on open tasks, "Stop focus" on the task of the running session
  if (ctx.focus) {
    const focus = ctx.focus;
    if (focus.taskId === t.id && !focus.state.away) {
      menu.addItem((m) => m.setTitle(tr("focus.stopFocus")).setIcon("square").onClick(() => void focus.stop()));
    } else if (t.status === " ") {
      menu.addItem((m) => m.setTitle(tr("focus.startFocus")).setIcon("timer").onClick(() => void focus.start(t.id)));
    }
  }
  menu.addSeparator();
  // A completed or failed task moves to the day it was completed on, which is never a later day
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  const open = t.status === " ";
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

  const others = ctx.store.lists.filter((l) => l.name !== list.name);
  if (others.length) {
    menu.addSeparator();
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToList")).setIcon("folder-input");
      const sub = (m as SubmenuCapableItem).setSubmenu?.();
      if (sub) {
        for (const l of others) {
          sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => void moveToList(ctx, t.id, l.name, "menu")));
        }
      }
    });
  }
  addGoalsSubmenu(ctx, menu, t, list);
  // Moving with Alt+↑/↓ and the clipboard belong to the Quiet Tasks view (see `addViewMenuItems`)
  ctx.addTaskMenuItems(menu, t);

  menu.addSeparator();
  // Blockers and waiting for people (open tasks only)
  // @tg: implements:: [[openspec:task-dependencies#Choosing blockers]] {reviewed: "fp:b966b4c17d91"}
  // @tg: implements:: [[openspec:waiting-for#Marking a task as waiting]] {reviewed: "fp:b966b4c17d91"}
  // @tg: implements:: [[openspec:waiting-for#Follow up and answer received]] {reviewed: "fp:b966b4c17d91"}
  if (t.status === " ") {
    menu.addItem((m) => m.setTitle(tr("view.blockedByMenu")).setIcon("lock").onClick(() => new BlockedByModal(ctx.app, ctx.store, t.id).open()));
    menu.addItem((m) => m.setTitle(tr("view.waitingForMenu")).setIcon("hourglass").onClick(() => openWaitingFor(ctx, t.id)));
    if (isWaiting(t)) {
      menu.addItem((m) => {
        m.setTitle(tr("view.followUp")).setIcon("calendar-clock");
        const sub = (m as SubmenuCapableItem).setSubmenu?.();
        if (sub) addFollowUpDays(ctx, sub, t.id);
      });
      menu.addItem((m) => m.setTitle(tr("view.answerReceived")).setIcon("message-circle-reply").onClick(() => void ctx.store.answerReceived(t.id)));
    }
    menu.addSeparator();
  }
  menu.addItem((m) => m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => ctx.selectTask(t.id)));
  menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => void openInFile(ctx, t.id)));
  menu.addItem((m) => m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(() => deleteTask(ctx, t, "menu")));
  return menu;
}

/**
 * Task menu of a row that is part of the batch selection: every action applies to all selected tasks, like the batch
 * bar's buttons, and ends batch mode. Actions for a single task ("Edit details", "Open file") are left out.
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
  if (tasks.some((h) => h.task.status !== " ")) {
    menu.addItem((m) => m.setTitle(tr("common.reopen")).setIcon("rotate-ccw").onClick(() => void batchReopen(ctx)));
  }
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
  if (targets.length) {
    menu.addSeparator();
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToList")).setIcon("folder-input");
      const sub = (m as SubmenuCapableItem).setSubmenu?.();
      if (sub) {
        for (const l of targets) {
          sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => void batchMoveToList(ctx, l.name)));
        }
      }
    });
  }

  menu.addSeparator();
  // Cut and copy end batch mode in finishCopy, as the other actions do
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.cut"), "Mod+X")).setIcon("scissors").onClick(() => void copyToClipboard(ctx, true)));
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.copy"), "Mod+C")).setIcon("copy").onClick(() => void copyToClipboard(ctx, false)));
  menu.addItem((m) => m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(() => void batchDelete(ctx)));
  return menu;
}

/**
 * "Goals" in the task menu: the active goals and the task's other goals, checked where the task names them, and "New
 * goal". Choosing one adds or removes the link at once.
 */
// @tg: implements:: [[openspec:task-rows#Goals in the task menu]] {reviewed: "fp:1335d9716900"}
function addGoalsSubmenu(ctx: TaskHost, menu: Menu, t: TaskNode, list: ListInfo) {
  const own = ctx.store.goalsOf(t, list);
  const goals = [...new Set([...ctx.store.activeGoals(), ...own])].sort((a, b) => a.name.localeCompare(b.name, "zh"));
  if (!ctx.store.lists.some((l) => l.name !== list.name)) menu.addSeparator();
  menu.addItem((m) => {
    m.setTitle(tr("goals.goals")).setIcon("target");
    const sub = (m as SubmenuCapableItem).setSubmenu?.();
    if (!sub) return;
    for (const g of goals) {
      const on = own.includes(g);
      sub.addItem((s: MenuItem) => s.setTitle(g.name).setChecked(on).onClick(() => void ctx.store.setTaskGoal(t.id, g, !on)));
    }
    if (goals.length) sub.addSeparator();
    sub.addItem((s: MenuItem) =>
      s
        .setTitle(tr("goals.newGoal"))
        .setIcon("plus")
        .onClick(() => {
          new TextPromptModal(ctx.app, {
            title: tr("goals.newGoal"),
            onSubmit: async (name) => {
              const goal = await ctx.store.createGoal(name);
              if (goal) await ctx.store.setTaskGoal(t.id, goal, true);
            },
          }).open();
        })
    );
  });
}

/** "Waiting for…": ask for a person and let the task wait for them */
export function openWaitingFor(ctx: TaskHost, id: string) {
  new WaitingForModal(ctx.app, ctx.store, id, (entry) => void addPerson(ctx, id, entry)).open();
}

/** Let the task `id` wait for the person `entry` too, unless it waits for them already */
export async function addPerson(ctx: TaskHost, id: string, entry: string) {
  const hit = ctx.store.find(id);
  if (!hit) return;
  await ctx.store.addWaiting(id, entry, (a, b) => samePerson(ctx, hit.list, a, b));
}

/** The entries of a task's menu that need the Quiet Tasks view: moving it up or down, and cut, copy and paste */
export function addViewMenuItems(ctx: QxViewContext, menu: Menu, t: TaskNode) {
  if (menuMoves(ctx, t)) {
    menu.addItem((m) => m.setTitle(menuShortcut(tr("view.moveUp"), "Alt+↑")).setIcon("arrow-up").onClick(() => void moveSelection(ctx, -1, { id: t.id })));
    menu.addItem((m) => m.setTitle(menuShortcut(tr("view.moveDown"), "Alt+↓")).setIcon("arrow-down").onClick(() => void moveSelection(ctx, 1, { id: t.id })));
  }

  menu.addSeparator();
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.cut"), "Mod+X")).setIcon("scissors").onClick(() => void copyToClipboard(ctx, true, t.id)));
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.copy"), "Mod+C")).setIcon("copy").onClick(() => void copyToClipboard(ctx, false, t.id)));
  if (canPasteHere(ctx)) {
    menu.addItem((m) => m.setTitle(menuShortcut(tr("view.paste"), "Mod+V")).setIcon("clipboard-paste").onClick(() => void pasteFromClipboard(ctx, { afterId: t.id })));
  }
}
