// Small building blocks shared by the boards
import { Menu, type ItemView } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { menuShortcut } from "@quiet-tasks/ui-obsidian/menu";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { allSelected, setBatchMode, toggleAll } from "#obsidian-plugin/view/task/batchSelect";

/**
 * Shows the view's title (getDisplayText) again on its tab and in its own header, after a change of the language.
 * Neither is in Obsidian's public API, so only if they exist
 */
// @tg: implements:: [[openspec:localization#Language setting]]
export function updateViewTitles(view: ItemView) {
  (view.leaf as { updateHeader?: () => void }).updateHeader?.();
  (view as { titleEl?: HTMLElement }).titleEl?.setText(view.getDisplayText());
}

export interface ResetOrder {
  /** Whether any task of the day has a manual order */
  enabled: boolean;
  onReset: () => void;
}

/** What the menu of a card header offers; an entry left out is not in the menu */
export interface CardMenu {
  onAdd?: () => void;
  onPaste?: () => void;
  /** Day cards: "Reset manual order", disabled when no task of the day has an order field */
  resetOrder?: ResetOrder;
  /** Ids of the rows the card shows, for "Select all"; left out where there is no batch mode */
  rowIds?: string[];
}

/**
 * Right-click and `⋯` menu of a card header, in groups: "New task", "Paste tasks from clipboard", then
 * "Reset manual order" and "Select all"
 */
// @tg: implements:: [[openspec:main-view#Card menus]]
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
export function openCardMenu(ctx: QxViewContext, ev: MouseEvent, { onAdd, onPaste, resetOrder, rowIds }: CardMenu) {
  ev.preventDefault();
  ev.stopPropagation();
  const menu = new Menu();
  if (onAdd) menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(onAdd));
  if (onPaste) {
    if (onAdd) menu.addSeparator();
    menu.addItem((m) => m.setTitle(menuShortcut(tr("view.paste"), "Mod+V")).setIcon("clipboard-paste").onClick(onPaste));
  }
  if ((onAdd || onPaste) && (resetOrder || rowIds)) menu.addSeparator();
  if (resetOrder) {
    menu.addItem((m) => {
      m.setTitle(tr("view.resetManualOrder")).setIcon("rotate-ccw").setDisabled(!resetOrder.enabled).onClick(() => {
        if (resetOrder.enabled) resetOrder.onReset();
      });
      // MenuItem has no tooltip API; its element is the undocumented `dom` property
      const dom = (m as unknown as { dom?: HTMLElement }).dom;
      if (dom && !resetOrder.enabled) {
        dom.addClass("qx-menu-item-hint");
        dom.setAttribute("aria-label", tr("view.noManuallyOrderedTasks"));
        dom.setAttribute("data-tooltip-position", "right");
      }
    });
  }
  if (rowIds) addSelectAllItem(ctx, menu, rowIds);
  menu.showAtMouseEvent(ev);
}

/**
 * "Select all" for the rows `ids` of a card, "Deselect all" once all of them are selected; disabled without rows.
 * Outside batch mode it turns batch mode on. `title`: the rows are those of a list's page, not of one card
 */
// @tg: implements:: [[openspec:task-rows#Select all from a card's menu]]
export function addSelectAllItem(ctx: QxViewContext, menu: Menu, ids: string[], title = false) {
  const all = ctx.batchMode && allSelected(ctx, ids);
  menu.addItem((m) =>
    m
      .setTitle(all ? tr("view.deselectAll") : tr("view.selectAll"))
      .setIcon(all ? "square" : "check-square")
      .setDisabled(!ids.length)
      .onClick(() => {
        if (!ids.length) return;
        if (!ctx.batchMode) setBatchMode(ctx, true);
        toggleAll(ctx, ids, title ? undefined : "menu");
        ctx.render();
      })
  );
}
