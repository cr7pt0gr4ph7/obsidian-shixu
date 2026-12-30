// The menu of the list name in a task row: a new task beside the row's, the list filter, and the list itself
import { Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { showMenu } from "@quiet-tasks/ui-obsidian/menu";
import type { ViewFilter } from "#obsidian-plugin/view/filters";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";

/** `contextDate`: the day of the card the row is in, if any */
// @tg: implements:: [[openspec:task-rows#List name menu]]
// @tg: implements:: [[decisions#A menu of its own for the list name]]
export function openListNameMenu(ctx: TaskHost, at: MouseEvent | { x: number; y: number }, t: TaskNode, list: ListInfo, contextDate?: string) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(list.name).setIcon("folder").setIsLabel(true));
  menu.addItem((m) =>
    m
      .setTitle(tr("view.addTask"))
      .setIcon("plus")
      .onClick(() => ctx.openAddModal({ ...ctx.newTaskPreset(t), ...(contextDate && { dateStr: contextDate }), defaultList: list.name }))
  );
  // The Today panel has no filters
  if (ctx.tagsClickable()) {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.modifyFilter")).setIsLabel(true));
    for (const negated of [false, true]) {
      const f: ViewFilter = { kind: "list", value: list.name, negated };
      menu.addItem((m) =>
        m
          .setTitle(tr(negated ? "view.hideTasksFromList" : "view.showTasksFromList"))
          .setIcon(negated ? "funnel-minus" : "funnel-plus")
          .setChecked(ctx.hasFilter(f))
          .onClick(() => ctx.toggleFilter(f))
      );
    }
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editList")).setIcon("pencil").onClick(() => ctx.editList(list.name)));
  menu.addItem((m) => m.setTitle(tr("view.openList")).setIcon("list").onClick(() => ctx.showList(list.name)));
  menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => ctx.openFile(list.path)));
  showMenu(menu, at);
}
