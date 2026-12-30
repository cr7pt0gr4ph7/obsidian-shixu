// The "Modify filter" section in the menus of the list name and the tags of a task row
import type { Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { ViewFilter } from "#obsidian-plugin/view/filters";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { makeLabel } from "@quiet-tasks/ui-obsidian/menu";

/** A separator, the label and the entries that show or hide the tasks of a list or tag; nothing in the Today panel, which has no filters */
// @tg: implements:: [[openspec:task-rows#List name menu]]
// @tg: implements:: [[openspec:task-rows#Tag menu]]
export function addFilterItems(ctx: TaskHost, menu: Menu, kind: "list" | "tag", value: string) {
  if (!ctx.tagsClickable()) return;
  const titles = kind === "list" ? (["view.showTasksFromList", "view.hideTasksFromList"] as const) : (["view.showTasksWithTag", "view.hideTasksWithTag"] as const);
  menu.addSeparator();
  menu.addItem((m) => makeLabel(m, tr("view.modifyFilter")));
  for (const negated of [false, true]) {
    const f: ViewFilter = { kind, value, negated };
    menu.addItem((m) =>
      m
        .setTitle(tr(titles[negated ? 1 : 0]))
        .setIcon(negated ? "funnel-minus" : "funnel-plus")
        .setChecked(ctx.hasFilter(f))
        .onClick(() => ctx.toggleFilter(f))
    );
  }
}
