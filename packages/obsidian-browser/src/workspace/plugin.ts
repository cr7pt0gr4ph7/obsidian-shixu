// The base class of plugins
import { Component } from "../events";
import { setIcon, setTooltip } from "../icons";
import { element } from "../ui/element";
import type { App } from "./app";
import type { Command } from "./hotkeys";
import type { WorkspaceLeaf } from "./leaf";
import { SettingTab } from "./settingsWindow";
import type { View } from "./view";

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  minAppVersion?: string;
  dir?: string;
}

export abstract class Plugin extends Component {
  constructor(
    public app: App,
    public manifest: PluginManifest
  ) {
    super();
  }

  private get dataPath(): string {
    return `${this.manifest.dir ?? `${this.app.vault.configDir}/plugins/${this.manifest.id}`}/data.json`;
  }
  /** The settings of the plugin from its `data.json`, or null if there is none */
  async loadData(): Promise<any> {
    const { adapter } = this.app.vault;
    return (await adapter.exists(this.dataPath)) ? JSON.parse(await adapter.read(this.dataPath)) : null;
  }
  async saveData(data: unknown): Promise<void> {
    const { adapter } = this.app.vault;
    await adapter.mkdir(this.dataPath.slice(0, this.dataPath.lastIndexOf("/")));
    await adapter.write(this.dataPath, JSON.stringify(data, null, 2));
  }

  addRibbonIcon(icon: string, title: string, callback: (ev: MouseEvent) => unknown): HTMLElement {
    const el = element("side-dock-ribbon-action clickable-icon", this.app.ribbonEl, "button");
    setIcon(el, icon);
    setTooltip(el, title);
    el.addEventListener("click", callback);
    this.register(() => el.remove());
    return el;
  }
  addStatusBarItem(): HTMLElement {
    const el = element("status-bar-item", this.app.statusBarEl);
    this.register(() => el.remove());
    return el;
  }
  addSettingTab(tab: PluginSettingTab) {
    this.app.setting.addSettingTab(tab);
    this.register(() => this.app.setting.removeSettingTab(tab));
  }
  registerView(type: string, make: (leaf: WorkspaceLeaf) => View) {
    this.app.viewRegistry.set(type, make);
    this.app.workspace.renewViews(type);
    this.register(() => {
      this.app.viewRegistry.delete(type);
      this.app.workspace.renewViews(type);
    });
  }

  /** Commands are known by their id with that of the plugin before it */
  addCommand(command: Command): Command {
    const { id, name } = this.manifest;
    this.app.commands.addCommand({ ...command, id: `${id}:${command.id}`, name: name ? `${name}: ${command.name}` : command.name });
    this.register(() => this.removeCommand(command.id));
    return command;
  }
  removeCommand(id: string) {
    this.app.commands.removeCommand(`${this.manifest.id}:${id}`);
  }

  /** `obsidian://<action>` links. The browser hands them to Obsidian, not to the page, which can run them itself with `openProtocolLink` */
  registerObsidianProtocolHandler(action: string, handler: (params: Record<string, string>) => unknown) {
    this.app.protocolHandlers.set(action, handler);
    this.register(() => this.app.protocolHandlers.delete(action));
  }
}

export abstract class PluginSettingTab extends SettingTab {
  constructor(
    app: App,
    public plugin: Plugin
  ) {
    super(app);
    this.id = plugin.manifest.id;
    this.name = plugin.manifest.name;
  }
}
