// A tab, in the main area or a sidebar, with the view it shows
import { Events } from "../events";
import { setIcon, setTooltip } from "../icons";
import { Scope } from "../keymap";
import { texts } from "../texts";
import { element } from "../ui/element";
import type { TFile } from "../vault/files";
import type { App } from "./app";
import { MarkdownView, type View } from "./view";

export type Side = "main" | "left" | "right";
export interface OpenState {
  active?: boolean;
  eState?: unknown;
  state?: unknown;
}

export interface ViewState {
  type: string;
  state?: unknown;
  active?: boolean;
}

export class WorkspaceLeaf extends Events {
  view: View | null = null;
  containerEl: HTMLElement;
  tabEl: HTMLElement;
  private tabIconEl: HTMLElement;
  private tabTitleEl: HTMLElement;
  /** What the tab would show if a plugin had registered the view */
  private missing: ViewState | null = null;

  constructor(
    readonly app: App,
    readonly side: Side = "main"
  ) {
    super();
    this.containerEl = element("workspace-leaf");
    this.tabEl = element("workspace-tab-header tappable");
    this.tabIconEl = element("workspace-tab-header-inner-icon", this.tabEl);
    this.tabTitleEl = element("workspace-tab-header-inner-title", this.tabEl);
    const closeEl = element("workspace-tab-header-inner-close-button clickable-icon", this.tabEl);
    setIcon(closeEl, "x");
    closeEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void this.detach();
    });
    this.tabEl.addEventListener("click", () => this.app.workspace.setActiveLeaf(this, { focus: true }));
    // Working in a view makes it the active one
    this.containerEl.addEventListener("focusin", () => this.app.workspace.setActiveLeaf(this));
    this.containerEl.addEventListener("mousedown", () => this.app.workspace.setActiveLeaf(this));
    this.updateHeader();
  }

  getViewState(): ViewState {
    return this.missing ?? { type: this.view?.getViewType() ?? "empty", state: this.view?.getState?.() };
  }
  async setViewState(state: ViewState, eState?: unknown) {
    this.missing = null;
    if (state.type === "empty") return this.closeView();
    const make = this.app.viewRegistry.get(state.type);
    if (!make) {
      this.missing = { type: state.type, state: state.state };
      return this.closeView();
    }
    await this.openView(() => make(this));
    await this.view?.setState?.(state.state, {});
    if (eState) this.view?.setEphemeralState?.(eState);
    if (state.active) this.app.workspace.setActiveLeaf(this, { focus: true });
  }

  async openFile(file: TFile, state?: OpenState) {
    this.missing = null;
    const focused = document.activeElement;
    await this.openView(() => this.createMarkdownView());
    const view = this.view as MarkdownView;
    if (!this.app.workspace.frame) this.addWayBack(view, focused);
    await view.loadFile(file);
    this.updateHeader();
    if (state?.eState) view.setEphemeralState(state.eState as { line?: number });
    if (state?.active !== false) this.app.workspace.setActiveLeaf(this, { focus: true });
    this.app.workspace.trigger("file-open", file);
  }
  protected createMarkdownView(): MarkdownView {
    return new MarkdownView(this);
  }

  /** Without tabs: a button and Escape close the note, and the focus returns to where it was in the view below */
  private addWayBack(view: MarkdownView, focused: Element | null) {
    const back = () => {
      void this.detach();
      if (focused instanceof HTMLElement && focused.isConnected) focused.focus({ preventScroll: true });
    };
    const backEl = element("view-header-back clickable-icon", null, "button");
    setIcon(backEl, "lucide-chevron-left");
    setTooltip(backEl, texts.back);
    backEl.addEventListener("click", back);
    view.headerEl.prepend(backEl);
    view.scope = new Scope(this.app.scope);
    view.scope.register([], "Escape", () => {
      back();
      return false;
    });
  }

  /** Closes the view that is there before the new one is made: a view of the same kind may be allowed only once */
  private async openView(make: () => View) {
    await this.closeView();
    const view = (this.view = make());
    view.containerEl.setAttribute("data-type", view.getViewType());
    this.containerEl.append(view.containerEl);
    await view.load();
    await view.onOpen();
    this.updateHeader();
  }
  private async closeView() {
    const view = this.view;
    if (!view) return;
    this.view = null;
    await view.onClose();
    view.unload();
    view.containerEl.remove();
    this.updateHeader();
  }

  /** Not in Obsidian's public API: shows the view's title and icon in the tab again */
  updateHeader() {
    const title = this.view?.getDisplayText() || "New tab";
    this.tabTitleEl.textContent = title;
    setIcon(this.tabIconEl, this.view?.getIcon() || "file");
    const titleEl = (this.view as { titleEl?: HTMLElement } | null)?.titleEl;
    if (titleEl) titleEl.textContent = title;
  }

  /** Closes the tab */
  async detach() {
    this.app.workspace.removeLeaf(this);
    await this.closeView();
  }
}
