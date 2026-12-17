// Small building blocks shared by the boards
import { Menu, setIcon } from "obsidian";
import { tr } from "../i18n";

export interface ResetOrder {
  /** Whether any task of the day has a manual order */
  enabled: boolean;
  onReset: () => void;
}

/**
 * Right-click menu of a section header with a "New task" item running `onAdd`.
 * With `resetOrder` (day cards), the menu also gets a "Reset manual order" item,
 * disabled when no task of the day has an order field.
 */
export function openSectionMenu(ev: MouseEvent, onAdd: () => void, resetOrder?: ResetOrder) {
  ev.preventDefault();
  ev.stopPropagation();
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(onAdd));
  if (resetOrder) {
    menu.addItem((m) => {
      m.setTitle(tr("view.resetManualOrder")).setIcon("rotate-ccw").setDisabled(!resetOrder.enabled).onClick(() => {
        if (resetOrder.enabled) resetOrder.onReset();
      });
      // MenuItem has no tooltip API; its element is the undocumented `dom` property
      const dom = (m as unknown as { dom?: HTMLElement }).dom;
      if (dom && !resetOrder.enabled) {
        dom.addClass("sx-menu-item-hint");
        dom.title = tr("view.noManuallyOrderedTasks");
      }
    });
  }
  menu.showAtMouseEvent(ev);
}

/** Empty state for boards rendered imperatively (see Empty.svelte) */
export function renderEmpty(parent: HTMLElement, text: string, icon = "check-circle-2") {
  const empty = parent.createDiv("sx-empty");
  setIcon(empty.createDiv("sx-empty-ic"), icon);
  empty.createDiv("sx-empty-text").setText(text);
}
