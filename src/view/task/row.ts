// Task row helpers: the secondary info (meta) shown on the right of a row, and the row's context menu
import { Menu, MenuItem, Notice } from "obsidian";
import { addDays, diffDays, fmtDate, humanDate, humanRepeat, overdueDays, parseDate, parseDateOrToday, today, WEEKDAYS } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";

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
    const wd = d ? " " + WEEKDAYS[d.getDay()] : "";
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
export function openTaskMenu(ctx: ShixuViewContext, ev: MouseEvent | { x: number; y: number }, t: TaskNode, list: ListInfo) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(t.status === " " ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => ctx.store.toggle(t.id)));
  if (t.status === " ") {
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => ctx.store.toggle(t.id, true)));
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => ctx.store.postpone(t.id, today())));
  menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => ctx.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 1)))));
  // Subtasks can be split off into a new top-level task right below their task
  if (!list.tasks.includes(t) && ctx.store.parentOf(t.id)) {
    menu.addItem((m) => m.setTitle(tr("view.moveToNewTask")).setIcon("list-plus").onClick(() => void ctx.moveToNewTask(t.id)));
  }
  // In My day and My week, top-level tasks can be put on the shelf (the "Shelved tasks" card) and taken off it again
  if ((ctx.section === "day" || ctx.section === "week") && list.tasks.includes(t)) {
    menu.addItem((m) =>
      m
        .setTitle(t.shelved ? tr("view.moveOutOfShelf") : tr("view.moveToShelf"))
        .setIcon(t.shelved ? "archive-restore" : "archive")
        .onClick(() => void ctx.store.setShelved([t.id], !t.shelved))
    );
  }
  menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").onClick(() => ctx.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 7)))));

  const others = ctx.store.lists.filter((l) => l.name !== list.name);
  if (others.length) {
    menu.addSeparator();
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToList")).setIcon("folder-input");
      const sub = (m as SubmenuCapableItem).setSubmenu?.();
      if (sub) {
        for (const l of others) {
          sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => void ctx.store.moveTask(t.id, l.name)));
        }
      }
    });
  }

  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => (ctx.selectedId = t.id)));
  menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => void ctx.openTaskInFile(t.id)));
  menu.addItem((m) =>
    m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(async () => {
      await ctx.store.remove(t.id);
      if (ctx.selectedId === t.id) ctx.selectedId = null;
      new Notice(tr("common.deleted"));
    })
  );
  if ("pageX" in ev) menu.showAtMouseEvent(ev);
  else menu.showAtPosition(ev);
}
