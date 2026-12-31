// The tabs in the main area and the two sidebars. There are no splits and no further windows
import { Events } from "../events";
import { setIcon, setTooltip } from "../icons";
import { element } from "../ui/element";
import type { App } from "./app";
import { WorkspaceLeaf, type Side } from "./leaf";
import { MarkdownView } from "./view";

/** The tabs of the main area or of a sidebar; the front one is shown */
class TabGroup {
  containerEl: HTMLElement;
  tabsEl: HTMLElement;
  contentEl: HTMLElement;
  front: WorkspaceLeaf | null = null;
  collapsed: boolean;

  constructor(readonly side: Side) {
    this.containerEl = element(side === "main" ? "workspace-split mod-root" : `workspace-split mod-sidedock mod-${side}-split`);
    this.tabsEl = element("workspace-tab-header-container", this.containerEl);
    this.contentEl = element("workspace-tab-container", this.containerEl);
    this.collapsed = side !== "main";
    this.containerEl.classList.toggle("is-collapsed", this.collapsed);
  }

  setCollapsed(collapsed: boolean) {
    this.collapsed = collapsed;
    this.containerEl.classList.toggle("is-collapsed", collapsed);
  }
  show(leaf: WorkspaceLeaf | null) {
    for (const l of new Set([this.front, leaf])) {
      l?.tabEl.classList.toggle("is-active", l === leaf);
      l?.containerEl.style.setProperty("display", l === leaf ? "" : "none");
    }
    this.front = leaf;
  }
  add(leaf: WorkspaceLeaf) {
    this.tabsEl.append(leaf.tabEl);
    this.contentEl.append(leaf.containerEl);
    if (this.front) leaf.containerEl.style.display = "none";
    else this.show(leaf);
  }
}

export class Workspace extends Events {
  /** All tabs, from the oldest to the newest */
  leaves: WorkspaceLeaf[] = [];
  activeLeaf: WorkspaceLeaf | null = null;
  layoutReady = false;
  private waiting: (() => unknown)[] = [];
  private lastMain: WorkspaceLeaf | null = null;
  private hasFrame = true;
  private ui: { containerEl: HTMLElement; groups: Record<Side, TabGroup> } | null = null;

  constructor(protected app: App) {
    super();
  }

  /** Made when something is shown for the first time, so that an app without a page needs no document */
  private get elements() {
    if (this.ui) return this.ui;
    const groups = { left: new TabGroup("left"), main: new TabGroup("main"), right: new TabGroup("right") };
    const containerEl = element("workspace");
    if (!this.hasFrame) {
      groups.main.tabsEl.remove();
      containerEl.append(groups.main.containerEl);
      return (this.ui = { containerEl, groups });
    }
    containerEl.append(groups.left.containerEl, groups.main.containerEl, groups.right.containerEl);
    for (const side of ["left", "right"] as const) {
      const toggleEl = element(`sidebar-toggle-button mod-${side} clickable-icon`, null, "button");
      setIcon(toggleEl, `lucide-panel-${side}`);
      setTooltip(toggleEl, `Show or hide the ${side} sidebar`);
      toggleEl.addEventListener("click", () => groups[side].setCollapsed(!groups[side].collapsed));
      if (side === "left") groups.main.containerEl.prepend(toggleEl);
      else groups.main.containerEl.append(toggleEl);
    }
    return (this.ui = { containerEl, groups });
  }
  get containerEl(): HTMLElement {
    return this.elements.containerEl;
  }
  /** Whether there are tabs and sidebars. Without them a note lies over the view, and closes when that comes back */
  get frame(): boolean {
    return this.hasFrame;
  }
  /** Before anything is shown */
  setFrame(frame: boolean) {
    if (this.ui && frame !== this.hasFrame) throw new Error("The workspace is already shown");
    this.hasFrame = frame;
  }
  private get noteLeaf(): WorkspaceLeaf | undefined {
    return this.leaves.find((l) => l.view instanceof MarkdownView);
  }
  isCollapsed(side: "left" | "right"): boolean {
    return this.ui?.groups[side].collapsed ?? true;
  }

  protected createLeaf(side: Side): WorkspaceLeaf {
    return new WorkspaceLeaf(this.app, side);
  }
  private addLeaf(side: Side): WorkspaceLeaf {
    const leaf = this.createLeaf(side);
    this.leaves.push(leaf);
    this.elements.groups[side].add(leaf);
    return leaf;
  }
  /** Takes a tab away; the one next to it comes to the front. The leaf closes its view itself */
  removeLeaf(leaf: WorkspaceLeaf) {
    if (!this.leaves.includes(leaf)) return;
    const group = this.elements.groups[leaf.side];
    const siblings = this.leaves.filter((l) => l.side === leaf.side);
    const i = siblings.indexOf(leaf);
    const next = siblings[i + 1] ?? siblings[i - 1] ?? null;
    this.leaves = this.leaves.filter((l) => l !== leaf);
    leaf.tabEl.remove();
    leaf.containerEl.remove();
    if (group.front === leaf) group.show(next);
    if (!next && leaf.side !== "main") group.setCollapsed(true);
    if (this.lastMain === leaf) this.lastMain = leaf.side === "main" ? next : null;
    if (this.activeLeaf !== leaf) return;
    this.activeLeaf = null;
    const active = leaf.side === "main" ? next : this.lastMain;
    if (active) this.setActiveLeaf(active);
  }

  /** The current tab, or with "tab" or true a new one. Splits and windows are new tabs, too */
  getLeaf(newLeaf?: boolean | "tab" | "split" | "window"): WorkspaceLeaf {
    if (newLeaf === true || typeof newLeaf === "string") return this.addLeaf("main");
    // The view stays below a note, as nothing else would lead back to it
    if (!this.hasFrame) return this.noteLeaf ?? this.addLeaf("main");
    // What is opened from a sidebar goes into the main area
    const active = this.activeLeaf?.side === "main" ? this.activeLeaf : this.lastMain;
    return active ?? this.addLeaf("main");
  }
  /** Null if there are no sidebars */
  getRightLeaf(_split: boolean): WorkspaceLeaf | null {
    return this.hasFrame ? this.addLeaf("right") : null;
  }
  getLeftLeaf(_split: boolean): WorkspaceLeaf | null {
    return this.hasFrame ? this.addLeaf("left") : null;
  }
  getLeavesOfType(type: string): WorkspaceLeaf[] {
    return this.leaves.filter((l) => l.getViewState().type === type);
  }
  iterateAllLeaves(callback: (leaf: WorkspaceLeaf) => unknown) {
    for (const leaf of [...this.leaves]) callback(leaf);
  }
  detachLeavesOfType(type: string) {
    for (const leaf of this.getLeavesOfType(type)) void leaf.detach();
  }
  /**
   * After a plugin registered a type of view or took it back: the tabs with such views make them again. Without the plugin
   * they stay empty, until it is back
   */
  renewViews(type: string) {
    for (const leaf of this.getLeavesOfType(type)) void leaf.setViewState(leaf.getViewState());
  }

  /** Brings a tab to the front and opens the sidebar it is in */
  async revealLeaf(leaf: WorkspaceLeaf) {
    const group = this.elements.groups[leaf.side];
    group.show(leaf);
    group.setCollapsed(false);
  }
  setActiveLeaf(leaf: WorkspaceLeaf, options?: { focus?: boolean }) {
    const changed = this.activeLeaf !== leaf;
    this.activeLeaf = leaf;
    if (leaf.side === "main") this.lastMain = leaf;
    this.elements.groups[leaf.side].show(leaf);
    if (!this.hasFrame && !(leaf.view instanceof MarkdownView)) void this.noteLeaf?.detach();
    if (options?.focus) this.focusView(leaf);
    if (changed) this.trigger("active-leaf-change", leaf);
  }
  /** The keys go to the view; a view that put the focus into one of its fields keeps it */
  private focusView(leaf: WorkspaceLeaf) {
    const el = (leaf.view as { contentEl?: HTMLElement } | null)?.contentEl;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }

  getActiveViewOfType<T>(type: abstract new (...args: never[]) => T): T | null {
    const view = this.activeLeaf?.view;
    return view instanceof (type as unknown as new () => object) ? (view as T) : null;
  }
  getActiveFile() {
    return (this.activeLeaf?.view as { file?: unknown } | null)?.file ?? null;
  }

  /** Opens the note a link leads to. As in Obsidian, a note that isn't there is made */
  async openLinkText(linktext: string, sourcePath: string, newLeaf?: boolean | "tab" | "split" | "window") {
    const { vault, metadataCache } = this.app;
    const [path, sub] = linktext.split("#");
    let file = metadataCache.getFirstLinkpathDest(path || sourcePath, sourcePath);
    if (!file) file = await vault.create(/\.md$/i.test(path) ? path : `${path}.md`, "");
    const cache = metadataCache.getFileCache(file);
    const target = sub?.startsWith("^")
      ? cache?.blocks?.[sub.slice(1).toLowerCase()]
      : cache?.headings?.find((h) => h.heading.toLowerCase() === sub?.toLowerCase());
    await this.getLeaf(newLeaf).openFile(file, { active: true, eState: target && { line: target.position.start.line } });
  }

  // ---------- Start ----------

  onLayoutReady(callback: () => unknown) {
    if (this.layoutReady) callback();
    else this.waiting.push(callback);
  }
  setLayoutReady() {
    this.layoutReady = true;
    for (const callback of this.waiting.splice(0)) callback();
    this.trigger("layout-ready");
  }
}
