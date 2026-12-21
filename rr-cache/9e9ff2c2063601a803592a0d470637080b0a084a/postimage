// Task row helpers: the secondary info (meta) shown on the right of a row, and the row's context menu
import { Menu, MenuItem, Notice } from "obsidian";
import { addDays, diffDays, fmtDate, humanDate, humanRepeat, overdueDays, parseDate, parseDateOrToday, today, weekdayShort } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { batchSelection, menuActsOnBatch, runBatch, type BatchAction } from "./batchSelect";
import { reportChange, reportMove, reportReschedule, reportToggle, rescheduleValue } from "../hints/report";

interface SubmenuCapableItem {
  setSubmenu?: () => Menu;
}

export interface TaskMeta {
  repeat: string | null;
  /** Date / span chip: its class and text */
  date: { cls: string; text: string } | null;
  /** Days postponed or overdue */
  postponed: number;
  /** For completed and failed tasks: "Completed <date>" */
  completed: string | null;
}

/** Secondary info of a task row; `contextDate` is the day the row is shown for (multi-day tasks show "day n of m") */
// @tg: implements:: [[openspec:planning-boards#Multi-day progress badge]]
// @tg: implements:: [[openspec:task-rows#Row meta information]]
// @tg: implements:: [[openspec:task-rows#Meta of completed tasks]]
export function taskMeta(t: TaskNode, contextDate?: string): TaskMeta {
  if (t.status !== " ") {
    const d = parseDate(t.completedAt);
    const wd = d ? " " + weekdayShort(d.getDay()) : "";
    return {
      repeat: null,
      date: null,
      postponed: 0,
      completed: (t.status === "x" ? tr("view.completedPrefix") : tr("view.failedPrefix")) + (t.completedAt ? `${t.completedAt}${wd}` : ""),
    };
  }
  const time = t.time ? ` ${t.time}` : "";
  const isOverdue = overdueDays(t.due) > 0;
  let date: TaskMeta["date"] = null;
  if (t.startDate && t.due && t.startDate < t.due) {
    const totalDays = diffDays(t.startDate, t.due) + 1;
    const sObj = parseDate(t.startDate);
    const eObj = parseDate(t.due);
    const rangeTxt = sObj && eObj ? `${sObj.getMonth() + 1}/${sObj.getDate()}~${eObj.getMonth() + 1}/${eObj.getDate()}` : `${t.startDate}~${t.due}`;
    const dayIdx = contextDate && contextDate >= t.startDate && contextDate <= t.due ? diffDays(t.startDate, contextDate) + 1 : 0;
    const spanTxt = dayIdx > 0 ? tr("view.spanDayOf", { rangeTxt, dayIdx, totalDays }) : tr("view.spanTotalDays", { rangeTxt, totalDays });
    date = { cls: "sx-meta-span" + (isOverdue ? " is-overdue" : ""), text: spanTxt + time };
  } else if (t.due) {
    date = { cls: "sx-meta-due" + (isOverdue ? " is-overdue" : ""), text: humanDate(t.due) + time };
  } else if (t.startDate) {
    date = { cls: "sx-meta-span", text: tr("view.from", { date: humanDate(t.startDate) }) + time };
  } else if (t.time) {
    date = { cls: "sx-meta-due", text: t.time };
  }
  return {
    repeat: t.repeat ? "↻ " + humanRepeat(t.repeat) : null,
    date,
    postponed: t.postponed || overdueDays(t.due),
    completed: null,
  };
}

// @tg: implements:: [[openspec:task-rows#Task menu]]
// @tg: implements:: [[openspec:planning-boards#Shelving from My day and My week]]
/**
 * The menu of a task row. `shelf: false` leaves out "Move to shelf" / "Move out of shelf", e.g. for tasks listed under
 * "Matches in other views", which My day and My week don't show
 */
export function openTaskMenu(
  ctx: ShixuViewContext,
  ev: MouseEvent | { x: number; y: number },
  t: TaskNode,
  list: ListInfo,
  { shelf = true }: { shelf?: boolean } = {}
) {
  const menu = menuActsOnBatch(ctx, t.id) ? batchTaskMenu(ctx) : singleTaskMenu(ctx, t, list, shelf);
  if ("pageX" in ev) menu.showAtMouseEvent(ev);
  else menu.showAtPosition(ev);
}

function singleTaskMenu(ctx: ShixuViewContext, t: TaskNode, list: ListInfo, shelf: boolean): Menu {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(t.status === " " ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => {
    reportToggle(ctx.store, t.id, "menu");
    return ctx.store.toggle(t.id);
  }));
  if (t.status === " ") {
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => {
      reportToggle(ctx.store, t.id, "menu", true);
      return ctx.store.toggle(t.id, true);
    }));
  }
  menu.addSeparator();
  const reschedule = (date: string) => {
    reportReschedule(ctx.store, t.id, date, "menu");
    return ctx.store.postpone(t.id, date);
  };
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => reschedule(today())));
  menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => reschedule(fmtDate(addDays(parseDateOrToday(today()), 1)))));
  // In My day and My week, top-level tasks can be put on the shelf (the "Shelved tasks" card) and taken off it again
  if (shelf && (ctx.section === "day" || ctx.section === "week") && list.tasks.includes(t)) {
    menu.addItem((m) =>
      m
        .setTitle(t.shelved ? tr("view.moveOutOfShelf") : tr("view.moveToShelf"))
        .setIcon(t.shelved ? "archive-restore" : "archive")
        .onClick(() => {
          reportChange(ctx.store, t.id, t.shelved ? "unshelve" : "shelve", "menu");
          void ctx.store.setShelved([t.id], !t.shelved);
        })
    );
  }
  menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").onClick(() => reschedule(fmtDate(addDays(parseDateOrToday(today()), 7)))));
  // Subtasks can be split off into a new top-level task right below their task
  if (!list.tasks.includes(t) && ctx.store.parentOf(t.id)) {
    menu.addItem((m) => m.setTitle(tr("view.moveToNewTask")).setIcon("list-plus").onClick(() => void ctx.moveToNewTask(t.id)));
  }

  const others = ctx.store.lists.filter((l) => l.name !== list.name);
  if (others.length) {
    menu.addSeparator();
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToList")).setIcon("folder-input");
      const sub = (m as SubmenuCapableItem).setSubmenu?.();
      if (sub) {
        for (const l of others) {
          sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => {
            reportMove(ctx.store, t.id, l.name, "menu");
            void ctx.store.moveTask(t.id, l.name);
          }));
        }
      }
    });
  }

  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => (ctx.selectedId = t.id)));
  menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => void ctx.openTaskInFile(t.id)));
  menu.addItem((m) =>
    m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(async () => {
      const gone = subtreeIds(t);
      reportChange(ctx.store, t.id, "delete", "menu");
      await ctx.store.remove(t.id);
      if (ctx.selectedId && gone.includes(ctx.selectedId)) ctx.selectedId = null;
      // The usual menu leaves batch mode on; a deleted task, and its subtasks, drop out of every view's selection
      for (const set of ctx.batchSelections.values()) for (const id of gone) set.delete(id);
      new Notice(tr("common.deleted"));
    })
  );
  return menu;
}

/**
 * Task menu of a row that is part of the batch selection: every action applies to all selected tasks, like the batch
 * bar's buttons, and ends batch mode. Actions for a single task ("Edit details", "Open file") are left out.
 */
// @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]]
function batchTaskMenu(ctx: ShixuViewContext): Menu {
  const menu = new Menu();
  const tasks = batchSelection(ctx).map((id) => ctx.store.find(id)).filter((h) => !!h);
  const run = (fn: (ids: string[]) => Promise<number>, msg: (n: number) => string, action: BatchAction) => void runBatch(ctx, fn, msg, action);
  const reschedule = (date: string, msg: (n: number) => string) =>
    run((ids) => ctx.store.batchPostpone(ids, date), msg, { action: "reschedule", value: rescheduleValue(date) });

  if (tasks.some((h) => h.task.status === " ")) {
    menu.addItem((m) => m.setTitle(tr("view.markComplete")).setIcon("check").onClick(() => run((ids) => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }), { action: "complete" })));
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => run((ids) => ctx.store.batchFail(ids), (n) => tr("view.failedTasks", { count: n }), { action: "fail" })));
  }
  if (tasks.some((h) => h.task.status !== " ")) {
    menu.addItem((m) => m.setTitle(tr("common.reopen")).setIcon("rotate-ccw").onClick(() => run((ids) => ctx.store.batchReopen(ids), (n) => tr("view.reopenedTasks", { count: n }), { action: "reopen" })));
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => reschedule(today(), (n) => tr("view.movedTasksToToday", { count: n }))));
  menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => reschedule(fmtDate(addDays(parseDateOrToday(today()), 1)), (n) => tr("view.movedTasksToTomorrow", { count: n }))));
  // Only top-level tasks can be shelved: selected subtasks neither get the item nor count for it
  const topLevel = tasks.filter((h) => h.list.tasks.includes(h.task));
  if ((ctx.section === "day" || ctx.section === "week") && topLevel.length) {
    const allShelved = topLevel.every((h) => h.task.shelved);
    menu.addItem((m) =>
      m
        .setTitle(allShelved ? tr("view.moveOutOfShelf") : tr("view.moveToShelf"))
        .setIcon(allShelved ? "archive-restore" : "archive")
        .onClick(() =>
          run(
            (ids) => ctx.store.setShelved(ids, !allShelved),
            (n) => tr(allShelved ? "view.unshelvedTasksNotice" : "view.shelvedTasksNotice", { count: n }),
            { action: allShelved ? "unshelve" : "shelve" }
          )
        )
    );
  }
  menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").onClick(() => reschedule(fmtDate(addDays(parseDateOrToday(today()), 7)), (n) => tr("view.postponedTasksOneWeek", { count: n }))));

  // Lists that hold every selected task are left out: moving there would change nothing
  const targets = ctx.store.lists.filter((l) => !tasks.every((h) => h.list === l));
  if (targets.length) {
    menu.addSeparator();
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToList")).setIcon("folder-input");
      const sub = (m as SubmenuCapableItem).setSubmenu?.();
      if (sub) {
        for (const l of targets) {
          sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => run((ids) => ctx.store.batchMove(ids, l.name), (n) => tr("view.movedTasksTo", { count: n, target: l.name }), { action: "move", value: l.name })));
        }
      }
    });
  }

  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(() => run((ids) => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }), { action: "delete" })));
  return menu;
}

/** Ids of `t` and of all its subtasks, at any depth */
function subtreeIds(t: TaskNode): string[] {
  return [t.id, ...t.children.flatMap(subtreeIds)];
}
