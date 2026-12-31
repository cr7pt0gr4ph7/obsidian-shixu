// UI test harness: boots the real plugin (src/main.ts) against a fake Obsidian app in jsdom, opens the Quiet Tasks view
// and drives it with DOM events. Time is faked (default: Saturday 2026-12-05 10:00 local time).
import { vi } from "vitest";
import { MarkdownView, Menu, MenuItem, Modal, Notice, TFile, requestUrlMock, type FakeEditor } from "obsidian";
import QxPlugin from "#obsidian-plugin/main";
import { setLang } from "@quiet-tasks/i18n";
import { QxSettings } from "#obsidian-plugin/settings/index";
import { ENGLISH_GOAL_NAMES } from "@quiet-tasks/task-store/settings";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { QxView, VIEW_TYPE_QX } from "#obsidian-plugin/view/view";
import { TodayPanelView, VIEW_TYPE_TODAY } from "#obsidian-plugin/view/panel/view";
import { FakeApp, FakeLeaf } from "./app";
import { clipboard, installDom, media, setViewWidth } from "./dom";

export const NOW = "2026-12-05"; // a Saturday
export const TASKS = "Projects/Tasks";
export const MEMOS = "Projects/Memos";
export const GOALS = "Projects/Goals";
export const TEMPLATES = "Projects/Templates";

export interface SetupOptions {
  /** Files in the vault: path → content. Names without `.md` are put into the task folder as lists: `{ Home: "- [ ] a" }`; full paths with another extension (`Projects/Tasks/Lists.base`) are kept */
  files?: Record<string, string>;
  /** Folders that exist without files */
  folders?: string[];
  /** Saved settings (data.json); merged over sensible English defaults unless `rawData` is set */
  settings?: Partial<QxSettings> & Record<string, unknown>;
  /** Use exactly this as data.json (undefined: no settings file) */
  rawData?: unknown;
  /** The settings file exists but cannot be read (loading it throws) */
  unreadableData?: boolean;
  /** Local date-time of "now", e.g. "2026-12-05T10:00" */
  now?: string;
  /** Interface language (default English) */
  lang?: "en" | "zh";
  /** Open the view right away (default true) */
  open?: boolean;
  /** Emulate a touch device */
  coarse?: boolean;
  /** Play animations, as without "reduce motion" (default: reduced motion, so actions take effect at once) */
  motion?: boolean;
  /** Emulate a view this many pixels wide and load the plugin's stylesheet (default: no stylesheet) */
  width?: number;
  /**
   * Hotkeys the user bound in Obsidian's Hotkeys settings, by command id without the plugin id, e.g.
   * `{ "view-toggle-batch-mode": ["Alt+B"] }`; null: Obsidian has no hotkey manager the plugin can read
   */
  hotkeys?: Record<string, string[]> | null;
  /** Answers of `requestUrl` by address (status 200), e.g. calendar feeds; without one a request fails as offline */
  responses?: Record<string, string | { status: number; text: string } | (() => { status: number; text: string } | Promise<{ status: number; text: string }>)>;
}

export const BASE_SETTINGS: Partial<QxSettings> = {
  folder: TASKS,
  memoFolder: MEMOS,
  goalFolder: GOALS,
  templateFolder: TEMPLATES,
  templateTaskFolderName: "Tasks",
  templateListFolderName: "Lists",
  fieldNames: { ...ENGLISH_FIELD_NAMES },
  goalNames: { ...ENGLISH_GOAL_NAMES },
  quickAddLanguages: ["zh", "en"],
  listOrder: [],
  // The tests of batch mode expect a click to toggle a task, as before this setting existed
  batchClickSelectsOnly: "off",
  // The expected list files indent subtasks by two spaces, the default before this setting existed
  subtaskIndent: "2-spaces",
  // The expected list files write fields such as `[important::yes]`, the default before emoji shorthands were on by default
  emojiShorthands: false,
  focusLogFile: "Projects/Focus log.md",
  incomingTaskList: "Inbox",
};

/** Wait until pending promises (store writes, async click handlers) have run */
export async function settle() {
  for (let i = 0; i < 10; i++) {
    await vi.advanceTimersByTimeAsync(0);
  }
}

export type Mods = { ctrl?: boolean; shift?: boolean; alt?: boolean; meta?: boolean; repeat?: boolean };

export class Harness {
  app: FakeApp;
  plugin!: QxPlugin;
  data: { value: unknown; saves: number };

  constructor(data: { value: unknown; saves: number }) {
    this.data = data;
    this.app = new FakeApp(data);
  }

  get vault() {
    return this.app.vault;
  }
  get store() {
    return this.plugin.store;
  }
  get settings() {
    return this.plugin.settings;
  }
  /** Settings as last saved to data.json */
  get saved(): Record<string, any> {
    return this.data.value as Record<string, any>;
  }
  get notices() {
    return Notice.shown;
  }
  get clipboard() {
    return clipboard;
  }
  get leaf(): FakeLeaf | null {
    return this.app.workspace.getLeavesOfType(VIEW_TYPE_QX)[0] ?? null;
  }
  get view(): QxView {
    const v = this.leaf?.view;
    if (!(v instanceof QxView)) throw new Error("The Quiet Tasks view is not open");
    return v;
  }
  get ctx() {
    return this.view.ctx;
  }
  /** Root element of the view */
  get root(): HTMLElement {
    return this.view.contentEl;
  }
  /** The leaf of the Today panel, if one is open */
  get panelLeaf(): FakeLeaf | null {
    return this.app.workspace.getLeavesOfType(VIEW_TYPE_TODAY)[0] ?? null;
  }
  get panel(): TodayPanelView {
    const v = this.panelLeaf?.view;
    if (!(v instanceof TodayPanelView)) throw new Error("The Today panel is not open");
    return v;
  }
  /** Root element of the Today panel */
  get panelRoot(): HTMLElement {
    return this.panel.contentEl;
  }
  async openPanel() {
    await this.runCommand("Open Today panel");
  }
  /** The plugin's status bar item, or null when there is none or it is hidden */
  get statusBar(): HTMLElement | null {
    const el = this.app.__statusBar?.querySelector<HTMLElement>(".qx-status-bar") ?? null;
    return el && el.style.display !== "none" ? el : null;
  }
  /** The text of the status bar item ("" when there is no item) */
  get statusText(): string {
    return this.statusBar?.textContent ?? "";
  }
  /** The plugin's ribbon icon */
  get ribbon(): HTMLElement {
    const el = this.app.__ribbon[0]?.el;
    if (!el) throw new Error("No ribbon icon");
    return el;
  }

  // ---------- Commands and view lifecycle ----------

  command(name: string) {
    const cmd = this.app.__commands.find((c) => c.name === name || c.id === name);
    if (!cmd) throw new Error(`No command "${name}" (have: ${this.app.__commands.map((c) => c.name).join(", ")})`);
    return cmd;
  }

  /**
   * Run a command as the command palette or a hotkey does: a command with a check runs only if it is available, and
   * `runCommand` throws if it is not (use `pressHotkey` for a hotkey that does nothing then)
   */
  async runCommand(name: string) {
    const cmd = this.command(name);
    if (cmd.checkCallback) {
      if (!cmd.checkCallback(true)) throw new Error(`The command "${name}" is not offered now`);
      cmd.checkCallback(false);
    } else await cmd.callback?.();
    await settle();
  }

  /** Whether the command palette offers the command now (a command with `checkCallback` can hide itself) */
  commandOffered(name: string): boolean {
    const cmd = this.app.__commands.find((c) => c.name === name || c.id === name);
    if (!cmd) return false;
    return cmd.checkCallback ? cmd.checkCallback(true) !== false : true;
  }

  /** A hotkey bound to a command: runs it if it is available, like Obsidian's keymap, and returns whether it ran */
  async pressHotkey(name: string): Promise<boolean> {
    const cmd = this.command(name);
    let ran = true;
    if (!cmd.checkCallback) await cmd.callback?.();
    else if (cmd.checkCallback(true)) cmd.checkCallback(false);
    else ran = false;
    await settle();
    return ran;
  }

  /** Whether a command is offered in the command palette now */
  available(name: string): boolean {
    const cmd = this.command(name);
    return cmd.checkCallback ? !!cmd.checkCallback(true) : true;
  }

  /** The names of the plugin's commands the command palette offers now */
  get palette(): string[] {
    return this.app.__commands.filter((c) => (c.checkCallback ? !!c.checkCallback(true) : true)).map((c) => c.name);
  }

  async openView() {
    await this.runCommand("open");
  }

  async closeView() {
    await this.leaf?.detach();
    await settle();
  }

  /** Restart: reload the plugin with the saved settings and the same vault */
  /** Let `ms` of fake time pass */
  async advance(ms: number) {
    await vi.advanceTimersByTimeAsync(ms);
    await settle();
  }
  async restart(open = true) {
    await this.closeView();
    this.plugin.onunload();
    const app = new FakeApp(this.data);
    // keep the vault
    (app as { vault: unknown }).vault = this.app.vault;
    (app as { fileManager: unknown }).fileManager = this.app.fileManager;
    (app as { metadataCache: unknown }).metadataCache = this.app.metadataCache;
    // and the hotkeys the user bound
    app.hotkeyManager = this.app.hotkeyManager;
    // Local storage stays on the device
    app.__localStorage = this.app.__localStorage;
    app.secretStorage = this.app.secretStorage;
    this.app = app;
    this.plugin = new QxPlugin(app as never, { id: "quiet-tasks" } as never);
    await this.plugin.onload();
    if (open) await this.openView();
  }

  // ---------- Notes, menus and links outside the view ----------

  /**
   * Open the note at `path` (created with `content` if given) in a new tab, in the editor (`mode` "source", which
   * stands for source mode and live preview) or the reading view ("preview"). `select` selects text: a string selects
   * its first occurrence, `[from, to]` the text between two offsets; `cursor` puts the cursor at an offset or at the
   * start of the first line holding a string. Returns the view and its editor
   */
  async openNote(
    path: string,
    content?: string,
    opts: { select?: string | [number, number]; cursor?: number | string; mode?: "source" | "preview" } = {}
  ): Promise<{ view: MarkdownView; editor: FakeEditor }> {
    if (content !== undefined) {
      if (this.vault.has(path)) await this.vault.externalModify(path, content);
      else this.vault.seed(path, content);
    }
    const file = this.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) throw new Error(`No note ${path}`);
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file, { active: true });
    const view = leaf.view as MarkdownView;
    view.mode = opts.mode ?? "source";
    const editor = view.editor as unknown as FakeEditor;
    const text = this.vault.text(path) ?? "";
    editor.setValue(text);
    const pos = (offset: number) => {
      const before = text.slice(0, offset).split("\n");
      return { line: before.length - 1, ch: before[before.length - 1].length };
    };
    if (opts.select !== undefined) {
      const [a, b] = typeof opts.select === "string" ? [text.indexOf(opts.select), text.indexOf(opts.select) + opts.select.length] : opts.select;
      if (a < 0) throw new Error(`No text ${JSON.stringify(opts.select)} in ${path}`);
      editor.setSelection(pos(a), pos(b));
    } else if (opts.cursor !== undefined) {
      const at = typeof opts.cursor === "number" ? opts.cursor : text.split("\n").findIndex((l) => l.includes(opts.cursor as string));
      editor.setCursor(typeof opts.cursor === "number" ? pos(at) : { line: at, ch: 0 });
    }
    await settle();
    return { view, editor };
  }

  /** The editor's context menu of the active note, as Obsidian builds it with the plugins' "editor-menu" handlers */
  editorMenu(): Menu {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view) throw new Error("No note is the active tab");
    const menu = new Menu();
    // In the reading view Obsidian shows no editor menu
    if (view.getMode() === "source") this.app.workspace.trigger("editor-menu", menu, view.editor, view);
    Menu.last = menu;
    return menu;
  }

  /** The file menu of a file or folder in the file explorer, with the plugins' "file-menu" handlers */
  fileMenu(path: string): Menu {
    const file = this.vault.getAbstractFileByPath(path);
    if (!file) throw new Error(`No file or folder ${path}`);
    const menu = new Menu();
    this.app.workspace.trigger("file-menu", menu, file, "file-explorer");
    Menu.last = menu;
    return menu;
  }

  /**
   * Open an `obsidian://` link as Obsidian does: the action's handler gets the URL-decoded parameters (with `action`);
   * the vault was chosen by Obsidian already
   */
  async openLink(url: string) {
    const u = new URL(url);
    const action = u.host || u.pathname.replace(/^\/+/, "");
    const handler = this.app.__protocolHandlers.get(action);
    if (!handler) throw new Error(`No handler for obsidian://${action}`);
    const params: Record<string, string> = { action };
    for (const [k, v] of u.searchParams) params[k] = v;
    await handler(params);
    await settle();
    await this.advance(30);
  }

  // ---------- Queries ----------

  $(sel: string, root: ParentNode = this.root): HTMLElement | null {
    return root.querySelector<HTMLElement>(sel);
  }
  $$(sel: string, root: ParentNode = this.root): HTMLElement[] {
    return [...root.querySelectorAll<HTMLElement>(sel)];
  }
  /** The element matching `sel` whose text (trimmed) equals or contains `text` */
  byText(sel: string, text: string | RegExp, root: ParentNode = this.root): HTMLElement {
    const all = this.$$(sel, root);
    const hit =
      all.find((el) => (typeof text === "string" ? el.textContent?.trim() === text : text.test(el.textContent ?? ""))) ??
      (typeof text === "string" ? all.find((el) => el.textContent?.includes(text)) : undefined);
    if (!hit) throw new Error(`No ${sel} with text ${text} (have: ${all.map((e) => JSON.stringify(e.textContent?.trim())).join(", ")})`);
    return hit;
  }
  queryByText(sel: string, text: string | RegExp, root: ParentNode = this.root): HTMLElement | null {
    try {
      return this.byText(sel, text, root);
    } catch {
      return null;
    }
  }
  /** Header buttons and other `.qx-btn`s by label */
  button(text: string | RegExp, root: ParentNode = this.root): HTMLElement {
    return this.byText("button", text, root);
  }
  /** Sidebar entry (section, list, tag) by its label */
  railItem(label: string): HTMLElement {
    const items = this.$$(".qx-rail .qx-rail-item");
    const hit = items.find((el) => el.querySelector(".qx-rail-label")?.textContent === label);
    if (!hit) throw new Error(`No sidebar entry "${label}" (have: ${items.map((e) => e.querySelector(".qx-rail-label")?.textContent).join(", ")})`);
    return hit;
  }
  railLabels(selector = ".qx-rail-item"): string[] {
    return this.$$(`.qx-rail ${selector}`).map((el) => el.querySelector(".qx-rail-label")?.textContent ?? "");
  }
  /** Task row by title (first match) */
  row(title: string, root: ParentNode = this.root): HTMLElement {
    const rows = this.$$(".qx-task", root);
    const hit = rows.find((r) => r.querySelector(":scope > .qx-task-line .qx-title-text")?.textContent === title);
    if (!hit) throw new Error(`No task row "${title}" (have: ${this.titles(root).join(", ")})`);
    return hit;
  }
  queryRow(title: string, root: ParentNode = this.root): HTMLElement | null {
    try {
      return this.row(title, root);
    } catch {
      return null;
    }
  }
  /** Titles of all task rows in document order */
  titles(root: ParentNode = this.root): string[] {
    return this.$$(".qx-task", root).map((r) => r.querySelector(":scope > .qx-task-line .qx-title-text")?.textContent ?? "");
  }
  get board(): HTMLElement {
    return this.$(".qx-board")!;
  }
  get header(): HTMLElement {
    return this.$(".qx-header")!;
  }
  get detail(): HTMLElement | null {
    return this.$(".qx-detail");
  }
  /** Content of a file in the task folder (`Home` → `Projects/Tasks/Home.md`) or at a full path */
  file(nameOrPath: string): string | undefined {
    return this.vault.text(nameOrPath.endsWith(".md") ? nameOrPath : `${TASKS}/${nameOrPath}.md`);
  }
  /** Task lines (without the heading and blank lines) of a list file */
  lines(name: string): string[] {
    return (this.file(name) ?? "").split("\n").filter((l) => l.trim() && !l.startsWith("# "));
  }

  // ---------- Modals and menus ----------

  get modals() {
    return Modal.openModals;
  }
  /** The topmost open modal */
  get modal(): Modal {
    const m = Modal.openModals[Modal.openModals.length - 1];
    if (!m) throw new Error("No modal is open");
    return m;
  }
  get menu(): Menu {
    if (!Menu.last) throw new Error("No menu is open");
    return Menu.last;
  }
  menuItem(title: string | RegExp, menu: Menu = this.menu): MenuItem {
    const items = menu.items.filter((i) => !i.isSeparator);
    const hit = items.find((i) => (typeof title === "string" ? i.title === title : title.test(i.title)));
    if (!hit) throw new Error(`No menu item ${title} (have: ${items.map((i) => i.title).join(", ")})`);
    return hit;
  }
  /** Click a menu item of the open menu; a path like ["Status", "Done"] opens submenus */
  async chooseMenu(...path: (string | RegExp)[]) {
    let menu = this.menu;
    let item: MenuItem | undefined;
    for (const step of path) {
      item = this.menuItem(step, menu);
      if (item.submenu) menu = item.submenu;
    }
    Menu.last = null;
    await item!.callback?.(new MouseEvent("click"));
    await settle();
  }

  /** The open fuzzy picker, e.g. the list picker */
  get picker() {
    return this.modal as unknown as { inputEl: HTMLInputElement; shownTexts: string[] };
  }
  /** Choose "Move to list…" in the open menu and pick a list in the picker by typing its name and Enter */
  async chooseMoveToList(name: string) {
    await this.chooseMenu("Move to list…");
    await this.type(this.picker.inputEl, name);
    await this.press("Enter", {}, this.picker.inputEl);
  }

  // ---------- Input ----------

  /** Click like a mouse: mousedown moves the focus (to the clicked focusable element, else away from the focused one) */
  async click(el: Element, init: MouseEventInit = {}) {
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(down);
    if (!down.defaultPrevented) {
      const focusable = el.closest<HTMLElement>("button, input, select, textarea, a[href], [tabindex]");
      const active = document.activeElement as HTMLElement | null;
      if (focusable) {
        if (focusable !== active) focusable.focus();
      } else if (active && active !== document.body && !active.contains(el)) {
        active.blur();
      }
    }
    el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, ...init }));
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
    await settle();
  }
  /** One press and click of a pointer; `detail`: which click of a double-click it is */
  async pointerClick(el: Element, { detail = 1, pointerType = "mouse" } = {}) {
    const down = new MouseEvent("pointerdown", { bubbles: true, cancelable: true });
    Object.defineProperty(down, "pointerType", { value: pointerType });
    el.dispatchEvent(down);
    await this.click(el, { detail });
  }
  /** A double-click as browsers send it: both clicks, then "dblclick" at the element if it is still there */
  async pointerDblclick(el: Element, { pointerType = "mouse", gapMs = 120 } = {}) {
    await this.pointerClick(el, { pointerType });
    await this.advance(gapMs);
    await this.pointerClick(el, { detail: 2, pointerType });
    if (el.isConnected) await this.dblclick(el);
  }
  async dblclick(el: Element) {
    el.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
    await settle();
  }
  async contextmenu(el: Element) {
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
    await settle();
  }
  focus(el: HTMLElement) {
    el.focus();
  }
  async blur(el: HTMLElement) {
    el.blur();
    await settle();
  }
  /** Type into an input: set the value and fire "input" (like a user typing; `append` keeps the existing text) */
  async type(el: HTMLInputElement | HTMLTextAreaElement, text: string, { append = false } = {}) {
    if (document.activeElement !== el) el.focus();
    el.value = append ? el.value + text : text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  }
  /** Set an input's value and fire "change" (and "input") */
  async change(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string | boolean) {
    if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = value as boolean;
    else el.value = value as string;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
  }
  /** Click a checkbox, toggling it and firing click/input/change */
  async toggle(el: HTMLInputElement) {
    el.click();
    await settle();
  }
  /**
   * Press a key with the focused element (or `el`) as target. Like Obsidian, the active view's Scope sees the key
   * first (see the capturing listener in `setup`).
   */
  async press(key: string, mods: Mods = {}, el: Element | null = null) {
    const target = el ?? (document.activeElement as Element) ?? document.body;
    const init: KeyboardEventInit = {
      key,
      bubbles: true,
      cancelable: true,
      ctrlKey: !!mods.ctrl,
      shiftKey: !!mods.shift,
      altKey: !!mods.alt,
      metaKey: !!mods.meta,
    };
    target.dispatchEvent(new KeyboardEvent("keydown", { ...init, repeat: !!mods.repeat }));
    target.dispatchEvent(new KeyboardEvent("keyup", init));
    await settle();
  }

  /**
   * Cut, copy or paste as Ctrl/Cmd+X, C or V does: a clipboard event on the focused element (or `el`), whose
   * clipboardData reads and writes `clipboard.text`. Without a handler that prevents the default, the browser's own
   * action happens: copying or cutting the selected text, pasting into a focused text field.
   */
  async clipboardEvent(type: "copy" | "cut" | "paste", el: Element | null = null) {
    const target = el ?? (document.activeElement as Element) ?? document.body;
    let written: string | null = null;
    const ev = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "clipboardData", {
      value: {
        setData: (_format: string, value: string) => {
          if (clipboard.failing) throw new Error("clipboard unavailable");
          written = value;
        },
        getData: () => clipboard.text ?? "",
      },
    });
    target.dispatchEvent(ev);
    if (ev.defaultPrevented) {
      if (written !== null) clipboard.text = written;
    } else if (type === "paste") {
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        target.value += clipboard.text ?? "";
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      const field = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ? target : null;
      const selected = field ? field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0) : (document.getSelection()?.toString() ?? "");
      if (selected) clipboard.text = selected;
      if (field && type === "cut") {
        field.value = field.value.slice(0, field.selectionStart ?? 0) + field.value.slice(field.selectionEnd ?? 0);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    await settle();
  }

  // ---------- Drag and drop ----------

  /** Drag `source` onto `target`: dragstart, dragover, drop and dragend with a shared DataTransfer */
  /**
   * Drag `source` onto `target` and drop it there. `x` is the pointer's clientX over the target: jsdom has no layout,
   * so every box is at 0 with no width, and any `x` above 0 is on the right half of a row's line
   */
  async drag(source: Element, target: Element, { x = 0 }: { x?: number } = {}) {
    const dt = new FakeDataTransfer();
    fireDrag(source, "dragstart", dt);
    fireDrag(target, "dragenter", dt, null, 0, x);
    fireDrag(target, "dragover", dt, null, 0, x);
    await settle();
    fireDrag(target, "drop", dt, null, 0, x);
    await settle();
    fireDrag(source, "dragend", dt);
    await settle();
  }

  /** Start dragging and hover over a target, returning a function that finishes the drag */
  async dragOver(source: Element, target: Element, { x = 0 }: { x?: number } = {}) {
    const dt = new FakeDataTransfer();
    fireDrag(source, "dragstart", dt);
    fireDrag(target, "dragenter", dt, null, 0, x);
    fireDrag(target, "dragover", dt, null, 0, x);
    await settle();
    return async () => {
      fireDrag(target, "drop", dt, null, 0, x);
      await settle();
      fireDrag(source, "dragend", dt);
      await settle();
    };
  }

  /**
   * Start dragging `source` and move the pointer over each of `targets` in turn: dragleave on the previous target
   * (with the next one as its relatedTarget), then dragenter and dragover on the next. `drop()` drops on the last
   * target, `cancel()` ends the drag there without a drop (as Escape does); both end with dragend. As in a browser,
   * there is no drop where the last dragover was not accepted (not cancelled). A target given as `[element, y]` gets the
   * pointer's height `y` as clientY, and `[element, y, x]` also `x` as clientX (jsdom has no layout: stub the boxes the
   * code measures)
   */
  async dragAcross(source: Element, ...targets: (Element | [Element, number] | [Element, number, number])[]) {
    const dt = new FakeDataTransfer();
    fireDrag(source, "dragstart", dt);
    let prev: Element | null = null;
    let y = 0;
    let x = 0;
    let accepted = false;
    for (const t of targets) {
      const [target, ty, tx = 0] = Array.isArray(t) ? t : [t, 0];
      if (prev) fireDrag(prev, "dragleave", dt, target);
      fireDrag(target, "dragenter", dt, prev, ty, tx);
      accepted = fireDrag(target, "dragover", dt, null, ty, tx).defaultPrevented;
      prev = target;
      y = ty;
      x = tx;
    }
    await settle();
    const end = async (drop: boolean) => {
      if (prev) fireDrag(prev, drop && accepted ? "drop" : "dragleave", dt, null, y, x);
      await settle();
      fireDrag(source, "dragend", dt);
      await settle();
    };
    return { drop: () => end(true), cancel: () => end(false) };
  }

  /**
   * Drag `text` from outside the view (a note, another app) over `target`; `types` adds drag data of other types. Returns
   * whether the view takes it, and `drop()`, which drops it there if so, and `cancel()`
   */
  async dragText(text: string, target: Element, types: Record<string, string> = {}) {
    const dt = new FakeDataTransfer();
    dt.setData("text/plain", text);
    for (const [type, value] of Object.entries(types)) dt.setData(type, value);
    fireDrag(target, "dragenter", dt);
    const taken = fireDrag(target, "dragover", dt).defaultPrevented;
    await settle();
    const end = async (type: "drop" | "dragleave") => {
      fireDrag(target, type, dt);
      await settle();
    };
    return { taken, effect: dt.dropEffect, drop: () => end(taken ? "drop" : "dragleave"), cancel: () => end("dragleave") };
  }

  /** Drag `source` out of the view and drop it on the note in `view`, as Obsidian does: the plugins' "editor-drop" handlers get the event */
  async dragToNote(source: Element, view: MarkdownView): Promise<Event> {
    const dt = new FakeDataTransfer();
    fireDrag(source, "dragstart", dt);
    const ev = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: dt });
    this.app.workspace.trigger("editor-drop", ev, view.editor, view);
    await settle();
    fireDrag(source, "dragend", dt);
    await settle();
    return ev;
  }

  // ---------- Touch ----------

  async touch(el: Element, from: { x: number; y: number }, to: { x: number; y: number } = from, holdMs = 0) {
    el.dispatchEvent(touchEvent("touchstart", [from]));
    if (holdMs) await vi.advanceTimersByTimeAsync(holdMs);
    if (to.x !== from.x || to.y !== from.y) el.dispatchEvent(touchEvent("touchmove", [to]));
    el.dispatchEvent(touchEvent("touchend", [], [to]));
    await settle();
  }

  /**
   * Move one finger over `el` along `points` (screen coordinates), in steps of at most 5 pixels as a real finger does,
   * then lift it (unless `lift` is false). `holdMs`: wait at the last point before lifting. Returns the touchmove
   * events, so a test can see which ones the view kept from scrolling (`defaultPrevented`).
   */
  async swipe(el: Element, points: { x: number; y: number }[], { holdMs = 0, lift = true }: { holdMs?: number; lift?: boolean } = {}): Promise<Event[]> {
    const moves: Event[] = [];
    el.dispatchEvent(touchEvent("touchstart", [points[0]]));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5));
      for (let k = 1; k <= n; k++) {
        const ev = touchEvent("touchmove", [{ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }]);
        el.dispatchEvent(ev);
        moves.push(ev);
      }
    }
    if (holdMs) await vi.advanceTimersByTimeAsync(holdMs);
    if (lift) el.dispatchEvent(touchEvent("touchend", [], [points[points.length - 1]]));
    await settle();
    return moves;
  }

  /** Lift the finger of a `swipe(..., { lift: false })` at `at` */
  async lift(el: Element, at: { x: number; y: number }) {
    el.dispatchEvent(touchEvent("touchend", [], [at]));
    await settle();
  }

  /** The newest undo notice (an Obsidian notice with an "Undo" button) that is still shown, or null */
  get undoNotice(): (Notice & { messageEl: HTMLElement }) | null {
    const n = [...Notice.instances].reverse().find((x) => !x.hidden && x.messageEl?.querySelector(".qx-undo-notice-btn"));
    return (n as (Notice & { messageEl: HTMLElement }) | undefined) ?? null;
  }
}

class FakeDataTransfer {
  private data = new Map<string, string>();
  effectAllowed = "all";
  dropEffect = "none";
  get types() {
    return [...this.data.keys()];
  }
  setData(type: string, value: string) {
    this.data.set(type, value);
  }
  getData(type: string) {
    return this.data.get(type) ?? "";
  }
  clearData() {
    this.data.clear();
  }
  setDragImage() {}
}

function fireDrag(el: Element, type: string, dt: FakeDataTransfer, relatedTarget: Element | null = null, clientY = 0, clientX = 0) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: dt });
  Object.defineProperty(ev, "relatedTarget", { value: relatedTarget });
  Object.defineProperty(ev, "clientY", { value: clientY });
  Object.defineProperty(ev, "clientX", { value: clientX });
  el.dispatchEvent(ev);
  return ev;
}

function touchEvent(type: string, touches: { x: number; y: number }[], changed: { x: number; y: number }[] = touches) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  const mk = (p: { x: number; y: number }) => ({ clientX: p.x, clientY: p.y, pageX: p.x, pageY: p.y, identifier: 0 });
  Object.defineProperty(ev, "touches", { value: touches.map(mk) });
  Object.defineProperty(ev, "changedTouches", { value: changed.map(mk) });
  return ev;
}

let keymapInstalled = false;
let currentHarness: Harness | null = null;

/** Close the views of the previous test, so their document listeners don't see this test's events */
export async function teardown() {
  const prev = currentHarness;
  currentHarness = null;
  if (!prev) return;
  for (const leaf of [...prev.app.workspace.leaves]) await leaf.detach().catch(() => {});
  prev.plugin?.onunload();
  prev.plugin?.unload();
  vi.useRealTimers();
}

/** Boot the plugin with the given vault and settings, and (by default) open the Quiet Tasks view */
export async function setup(opts: SetupOptions = {}): Promise<Harness> {
  installDom();
  await teardown();
  vi.useFakeTimers({ now: new Date(`${opts.now ?? `${NOW}T10:00`}:00`), toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame"] });
  setLang(opts.lang ?? "en");
  media.coarse = !!opts.coarse;
  media.reducedMotion = !opts.motion;
  setViewWidth(opts.width ?? null);
  clipboard.text = null;
  clipboard.failing = false;
  clipboard.unreadable = false;
  Notice.shown.length = 0;
  requestUrlMock.reset();
  for (const [url, r] of Object.entries(opts.responses ?? {})) requestUrlMock.responses.set(url, typeof r === "string" ? { status: 200, text: r } : r);
  Notice.instances.length = 0;
  Menu.last = null;
  for (const m of [...Modal.openModals]) m.close();
  document.body.replaceChildren();

  const value =
    "rawData" in opts
      ? opts.rawData
      : JSON.parse(JSON.stringify({ ...BASE_SETTINGS, ...(opts.settings ?? {}) }));
  const h = new Harness({ value, saves: 0 });
  currentHarness = h;
  if (opts.unreadableData) {
    h.app.__pluginData.load = async () => {
      throw new SyntaxError("Unexpected token in JSON");
    };
  }
  if (opts.hotkeys === null) h.app.hotkeyManager = null;
  for (const [id, keys] of Object.entries(opts.hotkeys ?? {})) h.app.hotkeyManager!.bind(`quiet-tasks:${id}`, ...keys);
  for (const f of opts.folders ?? []) h.vault.seedFolder(f);
  for (const [name, content] of Object.entries(opts.files ?? {})) {
    // A full path with another extension (e.g. a `.base` file) is seeded as it is
    const other = /\.[A-Za-z]+$/.test(name) && !name.endsWith(".md");
    const path = name.endsWith(".md") || other ? name : `${TASKS}/${name}.md`;
    const text = name.endsWith(".md") || other || content.startsWith("# ") ? content : `# ${name.slice(name.lastIndexOf("/") + 1)}\n\n${content}\n`;
    h.vault.seed(path, text);
  }

  if (!keymapInstalled) {
    keymapInstalled = true;
    // Obsidian's keymap: the active view's Scope handles its hotkeys before element listeners see the key
    document.addEventListener(
      "keydown",
      (ev) => {
        const hh = currentHarness;
        // A pushed scope without a parent keeps the keys from the scopes below it. Suggestion lists come before it: their
        // stand-in handles its keys itself
        const pushed = hh?.app.keymap.scopes.at(-1);
        if (pushed) {
          if (!(ev.target as Element).classList?.contains("is-suggesting") && pushed.handle(ev)) ev.stopImmediatePropagation();
          return;
        }
        // An open modal's scope sees the keys pressed inside it, and the views' scopes none
        const top = Modal.openModals[Modal.openModals.length - 1];
        if (top) {
          if (top.containerEl.contains(ev.target as Node) && top.scope.handle(ev)) ev.stopImmediatePropagation();
          return;
        }
        const leaf = hh?.app.workspace.activeLeaf;
        const view = leaf?.view as unknown as { scope?: { handle(ev: KeyboardEvent): boolean }; containerEl?: HTMLElement } | null;
        if (!view?.scope || !view.containerEl?.contains(ev.target as Node)) return;
        if (view.scope.handle(ev)) ev.stopImmediatePropagation();
      },
      true
    );
  }

  h.plugin = new QxPlugin(h.app as never, { id: "quiet-tasks" } as never);
  await h.plugin.onload();
  if (opts.open !== false) await h.openView();
  return h;
}

/** Computed style of an element (needs the `width` option, which loads the stylesheet) */
export function css(el: Element): CSSStyleDeclaration {
  return getComputedStyle(el);
}

/** Text content of an element with whitespace collapsed */
export function text(el: Element | null | undefined): string {
  return (el?.textContent ?? "").replace(/\s+/g, " ").trim();
}
