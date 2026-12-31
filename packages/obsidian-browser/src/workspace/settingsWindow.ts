// The window with the settings of the plugins (`app.setting`, not in Obsidian's public API)
import { texts } from "../texts";
import { element } from "../ui/element";
import { Modal } from "../ui/modal";
import type { App } from "./app";

export abstract class SettingTab {
  id = "";
  name = "";
  icon = "";
  containerEl: HTMLElement;
  constructor(public app: App) {
    this.containerEl = element("vertical-tab-content");
  }
  display() {}
  hide() {}
  /** The settings as data, from Obsidian 1.13 on */
  getSettingDefinitions(): unknown[] {
    return [];
  }
  update() {}
}

export class SettingsWindow {
  pluginTabs: SettingTab[] = [];
  activeTab: SettingTab | null = null;
  private modal: Modal | null = null;

  constructor(private app: App) {}

  addSettingTab(tab: SettingTab) {
    this.pluginTabs.push(tab);
  }
  removeSettingTab(tab: SettingTab) {
    if (this.activeTab === tab) this.close();
    this.pluginTabs = this.pluginTabs.filter((t) => t !== tab);
  }

  open() {
    if (this.modal) return;
    const modal = (this.modal = new Modal(this.app));
    modal.containerEl.classList.add("mod-settings-container");
    modal.modalEl.classList.add("mod-settings");
    this.updateTitle();
    modal.onClose = () => {
      this.leaveTab();
      this.modal = null;
    };
    // While it opens: then the focus goes to the first control of the settings
    modal.onOpen = () => {
      if (this.pluginTabs.length) this.openTab(this.pluginTabs[0]);
    };
    modal.open();
  }
  updateTitle() {
    this.modal?.setTitle(texts.settings);
  }
  close() {
    this.modal?.close();
  }

  openTabById(id: string): SettingTab | null {
    const tab = this.pluginTabs.find((t) => t.id === id) ?? null;
    if (tab && tab !== this.activeTab) this.openTab(tab);
    return tab;
  }
  private openTab(tab: SettingTab) {
    if (!this.modal) return;
    this.leaveTab();
    this.activeTab = tab;
    this.modal.contentEl.replaceChildren(...(this.pluginTabs.length > 1 ? [this.listOfTabs(tab)] : []), tab.containerEl);
    tab.display();
  }
  private leaveTab() {
    const tab = this.activeTab;
    this.activeTab = null;
    if (!tab) return;
    tab.hide();
    tab.containerEl.remove();
  }
  private listOfTabs(active: SettingTab): HTMLElement {
    const listEl = element("vertical-tab-header");
    for (const tab of this.pluginTabs) {
      const el = element("vertical-tab-nav-item", listEl, "button");
      el.textContent = tab.name;
      el.classList.toggle("is-active", tab === active);
      el.addEventListener("click", () => this.openTab(tab));
    }
    return listEl;
  }
}
