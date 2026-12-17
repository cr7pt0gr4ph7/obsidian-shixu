// Small building blocks shared by the boards
import { setIcon, Menu } from "obsidian";
import { tr } from "../../i18n";

/** Append a `.sx-col-count` badge showing `text` (default: `n`), with an "<n> tasks" tooltip. */
export function colCount(parent: HTMLElement, n: number, text: string = String(n)) {
  parent.createSpan({ cls: "sx-col-count", text, attr: { title: tr("view.numTasks", { count: n }) } });
}

export function renderEmpty(parent: HTMLElement, text: string, icon = "check-circle-2") {
  const empty = parent.createDiv("sx-empty");
  setIcon(empty.createDiv("sx-empty-ic"), icon);
  empty.createDiv("sx-empty-text").setText(text);
}

/**
 * Adds the "+" button of a section header and a right-click menu on the header
 * with a "New task" item, both running `onAdd`.
 * With `resetOrder` (day cards), the menu also gets a "Reset manual order" item,
 * disabled when no task of the day has an order field, and an icon button for it
 * is shown left of "+" while there are manually ordered tasks.
 */
export function addSectionAddButton(
  head: HTMLElement,
  title: string,
  onAdd: () => void,
  resetOrder?: { enabled: boolean; onReset: () => void }
) {
  if (resetOrder?.enabled) {
    const resetBtn = head.createEl("button", { cls: "sx-sec-add-btn sx-reset-order-btn", title: tr("view.resetManualOrder") });
    setIcon(resetBtn, "rotate-ccw");
    resetBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      resetOrder.onReset();
    });
  }
  const btn = head.createEl("button", { cls: "sx-sec-add-btn", title });
  setIcon(btn, "plus");
  btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    onAdd();
  });
  head.addEventListener("contextmenu", (ev) => {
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
  });
}
