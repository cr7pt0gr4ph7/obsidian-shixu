import { Setting, setIcon } from "obsidian";
import type {
  SettingControl,
  SettingDefinitionAction,
  SettingDefinition,
  SettingDefinitionGroup,
  SettingDefinitionItem,
  SettingDefinitionList,
  SettingDefinitionPage,
  SettingGroup,
  SettingGroupItem,
} from "obsidian";

/** What the renderer needs from the settings tab: reading and writing the values of `control` definitions */
export interface ControlStore {
  getControlValue(key: string): unknown;
  setControlValue(key: string, value: unknown): void | Promise<void>;
}

/** Labels of the buttons that stand in for a list's drag handle and delete button */
export interface ListLabels {
  moveUp: string;
  moveDown: string;
  delete: string;
}

/** What `renderSettingPages` needs besides the definitions */
export interface PageOptions {
  labels: ListLabels;
  /** Label of the button that leads from a page back to where its link is */
  back: string;
  /** Show the page at `path` (the ids of the pages leading to it; empty for the tab itself) by rendering again */
  navigate(path: string[]): void;
}

/** A page's id among the pages of its tab or parent page, as Obsidian 1.14 and later define it */
export const pageId = (page: SettingDefinitionPage) => page.id ?? page.name;

const evaluate = (v: boolean | (() => boolean) | undefined, fallback: boolean) => (v === undefined ? fallback : typeof v === "function" ? v() : v);

const isGroup = (item: SettingDefinitionItem): item is SettingDefinitionGroup | SettingDefinitionList =>
  "type" in item && (item.type === "group" || item.type === "list");
const isPage = (item: SettingDefinitionItem): item is SettingDefinitionPage => "type" in item && item.type === "page";

const descriptions = new WeakSet<SettingDefinition>();

/**
 * A row that only shows `desc`, for the first place of a group: Obsidian's setting groups have no description of their
 * own. Obsidian 1.13 and later show it as a row of the group (styled by `cls`); `renderSettingDefinitions` shows it
 * below the group's heading, like `new Setting(...).setHeading().setDesc(...)`. `controls` adds controls to the row; only
 * for groups without a heading, which show it as a row in every version.
 */
export function groupDescription(desc: string | DocumentFragment, controls?: (setting: Setting) => void): SettingDefinition {
  const def: SettingDefinition = {
    id: "description",
    // Obsidian skips definitions without a name, control, render or action
    name: "",
    desc,
    searchable: false,
    render: (setting) => {
      setting.setClass("qx-group-description");
      controls?.(setting);
    },
  };
  descriptions.add(def);
  return def;
}

const isDescription = (item: SettingGroupItem | undefined): item is SettingDefinition => !!item && descriptions.has(item as SettingDefinition);

// @tg: implements:: [[decisions#Settings tab from setting definitions]]
/**
 * Renders setting definitions (as returned by `getSettingDefinitions()`) with `new Setting(...)` rows, for Obsidian
 * versions before 1.13, which call `display()` instead of rendering the definitions themselves.
 *
 * Everything is rendered flat into `containerEl`: a group becomes a heading row (with the description of a
 * `groupDescription` in its first place), followed by its items. A list gets "Move up", "Move down" and "Delete" buttons in
 * place of Obsidian's drag handle and delete button, and its `addItem` becomes a row with a button. With `openPage`, a
 * page is a row that shows its name, description and `displayValue` and calls `openPage` when it is clicked (see
 * `renderSettingPages`); without it, pages are shown inline under their name. `visible` and `disabled` are evaluated
 * once per render, and search, `cls` and `extraButtons` of groups, and a page's `status` and `page` factory are not
 * supported.
 *
 * Returns the cleanup functions returned by `render` callbacks; call them before rendering again.
 */
export function renderSettingDefinitions(
  store: ControlStore,
  containerEl: HTMLElement,
  items: SettingDefinitionItem[],
  labels: ListLabels,
  openPage?: (page: SettingDefinitionPage) => void
): (() => void)[] {
  const cleanups: (() => void)[] = [];

  const renderDefinition = (def: SettingDefinition, list?: SettingDefinitionList, index = 0, count = 1) => {
    if (!evaluate(def.visible, true)) return;
    const setting = new Setting(containerEl).setName(def.name ?? "");
    if (def.desc) setting.setDesc(def.desc);
    if (def.render) {
      // SettingGroup only exists since Obsidian 1.11 and the rows are not grouped here; our callbacks don't use it
      const cleanup = def.render(setting, undefined as unknown as SettingGroup);
      if (cleanup) cleanups.push(cleanup);
    } else if (def.action) {
      const action = def.action;
      const disabled = evaluate((def as SettingDefinitionAction).disabled, false);
      setting.settingEl.toggleClass("is-disabled", disabled);
      if (!disabled) setting.settingEl.addEventListener("click", () => action(setting.settingEl, index));
    } else if (def.control) {
      renderControl(store, setting, def.control);
    }
    if (list?.onReorder) {
      const onReorder = list.onReorder;
      setting.addButton((b) =>
        b
          .setIcon("arrow-up")
          .setTooltip(labels.moveUp)
          .setDisabled(index === 0)
          .onClick(() => onReorder(index, index - 1))
      );
      setting.addButton((b) =>
        b
          .setIcon("arrow-down")
          .setTooltip(labels.moveDown)
          .setDisabled(index === count - 1)
          .onClick(() => onReorder(index, index + 1))
      );
    }
    if (list?.onDelete) {
      const onDelete = list.onDelete;
      setting.addButton((b) =>
        b
          .setIcon("trash-2")
          .setTooltip(labels.delete)
          .onClick(() => onDelete(index))
      );
    }
  };

  const renderPage = (page: SettingDefinitionPage) => {
    if (!evaluate(page.visible, true)) return;
    if (openPage) {
      // The whole row is the link, like Obsidian's own page entries; the button makes it reachable by keyboard, and its
      // click bubbles to the row
      const link = new Setting(containerEl).setName(page.name).setClass("qx-settings-page-link");
      link.settingEl.dataset.page = pageId(page);
      if (page.desc) link.setDesc(page.desc);
      const value = typeof page.displayValue === "function" ? page.displayValue() : page.displayValue;
      if (value) {
        const valueEl = link.controlEl.appendChild(containerEl.ownerDocument.createElement("span"));
        valueEl.className = "qx-settings-page-value";
        valueEl.textContent = value;
      }
      link.addButton((b) => b.setIcon("chevron-right").setTooltip(page.name).setClass("clickable-icon"));
      link.settingEl.addEventListener("click", () => openPage(page));
      return;
    }
    const heading = new Setting(containerEl).setName(page.name).setHeading();
    if (page.desc) heading.setDesc(page.desc);
    renderItems(page.items ?? []);
  };

  const renderGroup = (group: SettingDefinitionGroup | SettingDefinitionList) => {
    if (!evaluate(group.visible, true)) return;
    let groupItems = group.items ?? [];
    const description = isDescription(groupItems[0]) ? groupItems[0] : undefined;
    if (description) groupItems = groupItems.slice(1);
    if (group.heading) {
      const heading = new Setting(containerEl).setName(group.heading).setHeading();
      if (description?.desc) heading.setDesc(description.desc);
    } else if (description) {
      renderDefinition(description);
    }
    const list = group.type === "list" ? (group as SettingDefinitionList) : undefined;
    if (list && !groupItems.length && list.emptyState) new Setting(containerEl).setDesc(list.emptyState);
    groupItems.forEach((item, i) => {
      if (isPage(item)) renderPage(item);
      else renderDefinition(item, list, i, groupItems.length);
    });
    if (list?.addItem) {
      const { name, action } = list.addItem;
      new Setting(containerEl).setName(name).addButton((b) => b.setButtonText(name).onClick(() => action(b.buttonEl)));
    }
  };

  const renderItems = (defs: SettingDefinitionItem[]) => {
    for (const item of defs) {
      if (isGroup(item)) renderGroup(item);
      else if (isPage(item)) renderPage(item);
      else renderDefinition(item);
    }
  };

  renderItems(items);
  return cleanups;
}

/** The page with this id among `items` and the items of their groups */
function findPage(items: SettingDefinitionItem[], id: string): SettingDefinitionPage | undefined {
  for (const item of items) {
    if (isPage(item)) {
      if (pageId(item) === id) return item;
    } else if (isGroup(item)) {
      const page = (item.items ?? []).find((sub): sub is SettingDefinitionPage => isPage(sub) && pageId(sub) === id);
      if (page) return page;
    }
  }
  return undefined;
}

// @tg: implements:: [[decisions#Settings tab from setting definitions]]
/**
 * Renders setting definitions like `renderSettingDefinitions`, with pages as views of their own, as Obsidian 1.13 and
 * later show them: a page is a link row where it is defined, and opening it replaces the content of `containerEl` with a
 * header (a "Back" button and the page's name) and the page's items. `path` names the page to show; ids that no
 * longer lead to a page are dropped, so the nearest page that still exists is shown.
 *
 * Returns the cleanup functions returned by `render` callbacks; call them before rendering again.
 */
export function renderSettingPages(store: ControlStore, containerEl: HTMLElement, items: SettingDefinitionItem[], path: string[], options: PageOptions): (() => void)[] {
  const trail: SettingDefinitionPage[] = [];
  for (const id of path) {
    const page = findPage(items, id);
    if (!page || !evaluate(page.visible, true) || !page.items) break;
    trail.push(page);
    items = page.items;
  }
  const ids = trail.map(pageId);
  const page = trail[trail.length - 1];
  if (page) {
    const header = new Setting(containerEl).setName(page.name).setHeading().setClass("qx-settings-page-header");
    const back = containerEl.ownerDocument.createElement("button");
    back.type = "button";
    back.className = "clickable-icon qx-settings-back";
    back.setAttribute("aria-label", options.back);
    setIcon(back, "chevron-left");
    back.addEventListener("click", () => options.navigate(ids.slice(0, -1)));
    header.settingEl.prepend(back);
  }
  return renderSettingDefinitions(store, containerEl, items, options.labels, (sub) => options.navigate([...ids, pageId(sub)]));
}

/** Adds the component of a `control` definition, bound to `store` like Obsidian does it */
function renderControl(store: ControlStore, setting: Setting, control: SettingControl) {
  const value = store.getControlValue(control.key) ?? control.defaultValue;
  const disabled = evaluate(control.disabled, false);
  const validate = control.validate as ((v: unknown) => string | void | Promise<string | void>) | undefined;
  // Without a validator the value is handed on synchronously, so it is in place before any other handler runs
  const onChange = (v: unknown): void | Promise<void> => {
    if (!validate) return store.setControlValue(control.key, v);
    return (async () => {
      const error = await validate(v);
      setting.settingEl.toggleClass("is-invalid", !!error);
      if (!error) await store.setControlValue(control.key, v);
    })();
  };
  switch (control.type) {
    case "toggle":
      setting.addToggle((t) => t.setValue(value === true).setDisabled(disabled).onChange(onChange));
      break;
    case "dropdown":
      setting.addDropdown((d) => {
        for (const [k, label] of Object.entries(control.options)) d.addOption(k, label);
        d.setValue(String(value ?? "")).setDisabled(disabled).onChange(onChange);
      });
      break;
    case "text":
    case "file":
    case "folder":
      setting.addText((t) => {
        if ("placeholder" in control && control.placeholder) t.setPlaceholder(control.placeholder);
        t.setValue(String(value ?? "")).setDisabled(disabled).onChange(onChange);
      });
      break;
    case "textarea":
      setting.addTextArea((t) => {
        if (control.placeholder) t.setPlaceholder(control.placeholder);
        if (control.rows !== undefined) t.inputEl.rows = control.rows;
        t.setValue(String(value ?? "")).setDisabled(disabled).onChange(onChange);
      });
      break;
    case "number":
      setting.addText((t) => {
        t.inputEl.type = "number";
        if (control.placeholder) t.setPlaceholder(control.placeholder);
        if (control.min !== undefined) t.inputEl.min = String(control.min);
        if (control.max !== undefined) t.inputEl.max = String(control.max);
        if (control.step !== undefined) t.inputEl.step = String(control.step);
        t.setValue(typeof value === "number" ? String(value) : "").setDisabled(disabled);
        t.inputEl.addEventListener("change", () => {
          const n = parseFloat(t.inputEl.value);
          void onChange(Number.isNaN(n) ? (control.defaultValue ?? 0) : n);
        });
      });
      break;
    case "slider":
      setting.addSlider((s) =>
        s
          .setLimits(control.min, control.max, control.step)
          .setValue(typeof value === "number" ? value : control.min)
          .setDynamicTooltip()
          .setDisabled(disabled)
          .onChange(onChange)
      );
      break;
    case "color":
      setting.addColorPicker((c) => c.setValue(String(value ?? "")).setDisabled(disabled).onChange(onChange));
      break;
    // "secret": SecretStorage doesn't exist before Obsidian 1.11, so there is nothing to link the setting to
  }
}
