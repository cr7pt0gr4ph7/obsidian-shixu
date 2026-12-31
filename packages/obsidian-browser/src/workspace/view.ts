// What a tab shows
import { Component } from "../events";
import { setIcon, setTooltip } from "../icons";
import type { Scope } from "../keymap";
import { element } from "../ui/element";
import { TFile, type TAbstractFile } from "../vault/files";
import type { App } from "./app";
import type { WorkspaceLeaf } from "./leaf";

export abstract class View extends Component {
  app: App;
  containerEl: HTMLElement;
  icon = "file";
  navigation = false;
  /** The keys of the view while it is the active one */
  scope: Scope | null = null;

  constructor(public leaf: WorkspaceLeaf) {
    super();
    this.app = leaf.app;
    this.containerEl = element("workspace-leaf-content");
  }

  abstract getViewType(): string;
  abstract getDisplayText(): string;
  getIcon(): string {
    return this.icon;
  }
  getState(): Record<string, unknown> {
    return {};
  }
  async setState(_state: unknown, _result?: unknown): Promise<void> {}
  getEphemeralState(): Record<string, unknown> {
    return {};
  }
  setEphemeralState(_state: unknown) {}
  onResize() {}
  async onOpen(): Promise<void> {}
  async onClose(): Promise<void> {}
}

export abstract class ItemView extends View {
  headerEl: HTMLElement;
  /** Not in Obsidian's public API: the title in the header */
  titleEl: HTMLElement;
  actionsEl: HTMLElement;
  contentEl: HTMLElement;

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);
    this.navigation = true;
    this.headerEl = element("view-header", this.containerEl);
    this.titleEl = element("view-header-title", this.headerEl);
    this.actionsEl = element("view-actions", this.headerEl);
    this.contentEl = element("view-content", this.containerEl);
  }

  addAction(icon: string, title: string, callback: (ev: MouseEvent) => unknown): HTMLElement {
    const el = element("clickable-icon view-action", null, "a");
    this.actionsEl.prepend(el);
    setIcon(el, icon);
    setTooltip(el, title);
    el.addEventListener("click", callback);
    return el;
  }
}

/** A note, for reading only: its text as it is in the file */
export class MarkdownView extends ItemView {
  file: TFile | null = null;
  private lineEls: HTMLElement[] = [];

  getViewType() {
    return "markdown";
  }
  getDisplayText() {
    return this.file?.basename ?? "";
  }
  /** There is no editor, so it always is what Obsidian calls the reading view */
  getMode(): string {
    return "preview";
  }
  getState() {
    return { file: this.file?.path, mode: this.getMode() };
  }

  onload() {
    const isShown = (f: TAbstractFile) => f === this.file;
    this.registerEvent(this.app.vault.on("modify", (f: TAbstractFile) => isShown(f) && void this.show()));
    this.registerEvent(this.app.vault.on("rename", (f: TAbstractFile) => isShown(f) && this.leaf.updateHeader()));
    this.registerEvent(this.app.vault.on("delete", (f: TAbstractFile) => isShown(f) && void this.leaf.detach()));
  }

  async loadFile(file: TFile) {
    this.file = file;
    await this.show();
  }
  private async show() {
    if (!this.file) return;
    const text = await this.app.vault.read(this.file);
    const textEl = element("markdown-source-text");
    this.lineEls = text.split("\n").map((line) => {
      const el = element("markdown-line", textEl);
      el.textContent = line;
      return el;
    });
    this.contentEl.replaceChildren(textEl);
  }

  /** Scrolls to `line` and marks it */
  setEphemeralState(state: { line?: number } | null) {
    const el = state?.line === undefined ? undefined : this.lineEls[state.line];
    if (!el) return;
    this.contentEl.querySelector(".is-flashing")?.classList.remove("is-flashing");
    el.classList.add("is-flashing");
    el.scrollIntoView?.({ block: "center" });
  }
}
