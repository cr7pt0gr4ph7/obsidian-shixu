// The menu of a tag in a task row and of a tag's pill in the filter bar: the tag filter and, in a row, removing the tag from the task
import { sameTag } from "@quiet-tasks/task-parser/text/tags";
import { Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { makeLabel, showMenu } from "@quiet-tasks/ui-obsidian/menu";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { addFilterItems } from "./filterItems";

/** `tag`: without `#`; `t`: the task of the row the tag is in, if any */
// @tg: implements:: [[openspec:task-rows#Tag menu]]
// @tg: implements:: [[openspec:main-view#Tag pill menu]]
// @tg: implements:: [[decisions#A menu of its own for the list name]]
export function openTagChipMenu(ctx: TaskHost, at: MouseEvent | { x: number; y: number }, tag: string, t?: TaskNode) {
  const menu = new Menu();
  menu.addItem((m) => makeLabel(m, `#${tag}`));
  addFilterItems(ctx, menu, "tag", tag);
  // In batch mode it would be unclear whether the entry means this task or the selection
  if (t && !ctx.isBatchMode()) {
    menu.addSeparator();
    menu.addItem((m) =>
      m
        .setTitle(tr("view.removeContextTag"))
        .setIcon("trash-2")
        .onClick(() => {
          // As the task is now, not as it was when the menu opened
          const now = ctx.store.find(t.id)?.task;
          if (now) void ctx.store.update(t.id, { tags: now.tags.filter((x) => !sameTag(x, tag)) });
        })
    );
  }
  showMenu(menu, at);
}
