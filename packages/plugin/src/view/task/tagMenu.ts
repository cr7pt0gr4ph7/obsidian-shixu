// The menu of a tag in a task row: the tag filter, and removing the tag from the task
import { Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { showMenu } from "@quiet-tasks/ui-obsidian/menu";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { addFilterItems } from "./filterItems";

/** `tag`: without `#` */
// @tg: implements:: [[openspec:task-rows#Tag menu]]
// @tg: implements:: [[decisions#A menu of its own for the list name]]
export function openTagChipMenu(ctx: TaskHost, at: MouseEvent | { x: number; y: number }, t: TaskNode, tag: string) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(`#${tag}`).setIsLabel(true));
  addFilterItems(ctx, menu, "tag", tag);
  // In batch mode it would be unclear whether the entry means this task or the selection
  if (!ctx.isBatchMode()) {
    menu.addSeparator();
    menu.addItem((m) =>
      m
        .setTitle(tr("view.removeContextTag"))
        .setIcon("trash-2")
        .onClick(() => {
          // As the task is now, not as it was when the menu opened
          const now = ctx.store.find(t.id)?.task;
          if (now) void ctx.store.update(t.id, { tags: now.tags.filter((x) => x !== tag) });
        })
    );
  }
  showMenu(menu, at);
}
