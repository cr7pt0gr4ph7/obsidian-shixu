// Small building blocks shared by the boards
import { setIcon } from "obsidian";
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
