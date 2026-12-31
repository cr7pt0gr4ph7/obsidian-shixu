// The menu of the list name in a task row and of a list's pill in the filter bar: a new task, the list filter, and the list itself
import { Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { makeLabel, showMenu } from "@quiet-tasks/ui-obsidian/menu";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { addFilterItems } from "./filterItems";
import { hostSupports } from "#obsidian-plugin/hostFeatures";

/** `row`: the task row the name is in, with the day of its card, if any; without it "Add task" presets what "New task" does on the board */
// @tg: implements:: [[openspec:task-rows#List name menu]]
// @tg: implements:: [[openspec:main-view#List pill menu]]
// @tg: implements:: [[decisions#A menu of its own for the list name]]
export function openListNameMenu(ctx: TaskHost, at: MouseEvent | { x: number; y: number }, list: ListInfo, row?: { task: TaskNode; contextDate?: string }) {
  const menu = new Menu();
  menu.addItem((m) => makeLabel(m, list.name));
  menu.addItem((m) =>
    m
      .setTitle(tr("view.addTask"))
      .setIcon("plus")
      .onClick(() => ctx.openAddModal({ ...(row && ctx.newTaskPreset(row.task)), ...(row?.contextDate && { dateStr: row.contextDate }), defaultList: list.name }))
  );
  addFilterItems(ctx, menu, "list", list.name);
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editList")).setIcon("pencil").onClick(() => ctx.editList(list.name)));
  menu.addItem((m) => m.setTitle(tr("view.openList")).setIcon("list").onClick(() => ctx.showList(list.name)));
  if (hostSupports("openNotes")) menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => ctx.openFile(list.path)));
  showMenu(menu, at);
}
