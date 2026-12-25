import type { PluginSettingTab, SettingDefinitionItem, SettingDefinitionPage } from "obsidian";
import { pageId, renderSettingDefinitions } from "#obsidian-plugin/settings/compat";
import type { Harness } from "./harness";
import { text } from "./harness";

/**
 * Open the plugin's settings tab, attached to the document, as Obsidian before 1.13 shows it, and follow the links named
 * `path` to one of its pages (e.g. "Markdown settings", "Field names"). Returns the element of the tab.
 */
export function openSettings(h: Harness, ...path: string[]): HTMLElement {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.hide();
  tab.display();
  for (const name of path) {
    const link = [...tab.containerEl.querySelectorAll<HTMLElement>(".qx-settings-page-link")].find((x) => text(x.querySelector(".setting-item-name")) === name);
    if (!link) throw new Error(`No link to the settings page "${name}"`);
    link.click();
  }
  return tab.containerEl;
}

/** The row of the setting `name` on the page shown in `el` */
export function settingRow(el: HTMLElement, name: string): HTMLElement {
  const row = [...el.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name);
  if (!row) throw new Error(`No setting "${name}"`);
  return row;
}

/**
 * Show the settings page at `path` (ids, e.g. "markdown", "task-statuses") like Obsidian 1.13 and later: from the
 * definitions, in an element of its own outside the tab's `containerEl`, and rendered again on `update()`. The test sets
 * `apiVersion.current` to "1.13.0".
 */
export function openNativePage(h: Harness, ...path: string[]): HTMLElement {
  const tab = h.app.__settingTabs[0] as unknown as PluginSettingTab;
  tab.containerEl.remove();
  const el = document.body.appendChild(document.createElement("div"));
  let cleanups: (() => void)[] = [];
  tab.update = () => {
    for (const cleanup of cleanups) cleanup();
    el.replaceChildren();
    let items = tab.getSettingDefinitions();
    for (const id of path) {
      const page = items.flatMap((x) => ("type" in x && x.type === "group" ? ((x.items ?? []) as SettingDefinitionItem[]) : [x])).find((x) => "type" in x && x.type === "page" && pageId(x) === id);
      if (!page) throw new Error(`No settings page "${id}"`);
      items = (page as SettingDefinitionPage).items ?? [];
    }
    cleanups = renderSettingDefinitions(tab, el, items, { moveUp: "Move up", moveDown: "Move down", delete: "Delete" });
  };
  tab.update();
  return el;
}

/** The button with the text `label` among the settings in `el` */
export function settingButton(el: HTMLElement, label: string): HTMLButtonElement {
  const button = [...el.querySelectorAll<HTMLButtonElement>(".setting-item button")].find((b) => b.textContent === label);
  if (!button) throw new Error(`No button "${label}"`);
  return button;
}
