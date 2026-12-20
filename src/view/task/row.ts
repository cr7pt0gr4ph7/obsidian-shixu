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

/** An entry of the "Move to list" submenu: a list, or a folder with a submenu of the lists directly in it */
export type MoveTarget = { kind: "list"; name: string } | { kind: "folder"; path: string; lists: string[] };

/**
 * Groups list names for the "Move to list" submenu, keeping their order. Lists directly in a folder that holds more
 * than one entry (lists or subfolders) are grouped under that folder's path; every other list is shown by its full
 * name. Each entry takes the place of its first list, so the result is a two-level list however deep the folders go
 */
// @tg: implements:: [[openspec:task-rows#Task menu]]
export function moveTargets(names: string[]): MoveTarget[] {
  const parent = (name: string) => name.slice(0, Math.max(0, name.lastIndexOf("/")));
  // Number of entries (lists and subfolders) directly in each folder
  const entries = new Map<string, Set<string>>();
  for (const name of names) {
    let child = name;
    for (let dir = parent(name); dir; child = dir, dir = parent(dir)) {
      if (!entries.has(dir)) entries.set(dir, new Set());
      entries.get(dir)!.add(child);
    }
  }
  const result: MoveTarget[] = [];
  const folders = new Map<string, MoveTarget & { kind: "folder" }>();
  for (const name of names) {
    const dir = parent(name);
    if (!dir || entries.get(dir)!.size < 2) {
      result.push({ kind: "list", name });
      continue;
    }
    let folder = folders.get(dir);
    if (!folder) {
      folder = { kind: "folder", path: dir, lists: [] };
      folders.set(dir, folder);
      result.push(folder);
    }
    folder.lists.push(name);
  }
  return result;
}

// @tg: implements:: [[openspec:task-rows#Task menu]]
// @tg: implements:: [[openspec:planning-boards#Shelving from My day and My week]] {reviewed: "fp:fd87cd982360"}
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
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(t.status === " " ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => ctx.store.toggle(t.id)));
  if (t.status === " ") {
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => ctx.store.toggle(t.id, true)));
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => ctx.store.postpone(t.id, today())));
  menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => ctx.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 1)))));
  // In My day and My week, top-level tasks can be put on the shelf (the "Shelved tasks" card) and taken off it again
  if (shelf && (ctx.section === "day" || ctx.section === "week") && list.tasks.includes(t)) {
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
      if (!sub) return;
      const move = (name: string) => () => void ctx.store.moveTask(t.id, name);
      for (const e of moveTargets(others.map((l) => l.name))) {
        if (e.kind === "list") {
          sub.addItem((s: MenuItem) => s.setTitle(e.name).onClick(move(e.name)));
          continue;
        }
        sub.addItem((s: MenuItem) => {
          s.setTitle(e.path).setIcon("folder");
          const folderMenu = (s as SubmenuCapableItem).setSubmenu?.();
          for (const name of e.lists) {
            folderMenu?.addItem((f: MenuItem) => f.setTitle(name.slice(e.path.length + 1)).onClick(move(name)));
          }
        });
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
