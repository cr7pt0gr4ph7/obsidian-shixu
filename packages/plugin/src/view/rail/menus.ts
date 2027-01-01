// Context menus and prompts of lists, tags and contexts (sidebar, list sections and kanban columns)
import { Menu, Notice, Platform } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { ListAppearanceModal } from "#obsidian-plugin/view/modals/appearance";
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import { ContextModal } from "#obsidian-plugin/view/modals/context";
import { deleteContext, moveContext, sameContextChoice, type ContextFilter } from "@quiet-tasks/task-views/contexts";
import { findContext } from "@quiet-tasks/task-store/contexts";
import { cleanFolderName, cleanListName, foldersOf, listTitle } from "@quiet-tasks/task-store/lists/folders";
import { movedList, movedPath } from "@quiet-tasks/task-store/lists/rename";
import type { ListInfo } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import type { RailSort } from "@quiet-tasks/task-views/sidebarSort";
import { anchorRailRow, isRailTree, RAIL_SORTS, railRowOf, railSort, revealRailList, railSortIcon, setRailSort, toggleRailTree, type SortedRailGroup } from "./rail";
import { followListInFilters, hasFilter, renameListsInFilters } from "#obsidian-plugin/view/filters";
import { toggleRailFilter } from "./filterClicks";
import { pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
import { makeLabel, menuShortcut, showMenu } from "@quiet-tasks/ui-obsidian/menu";
import { addSelectAllItem } from "#obsidian-plugin/view/widgets";
import { FolderPickerModal } from "#obsidian-plugin/view/modals/folderPicker";
import { promptNewListWithTemplates, promptSaveListTemplate } from "#obsidian-plugin/view/templates";
import { hostSupports } from "#obsidian-plugin/hostFeatures";

/** `rowIds`: the list's rows shown below the header the menu belongs to, for "Select all"; none in the sidebar. `title`: that header is the title of the list's page */
// @tg: implements:: [[openspec:task-lists#List menu]]
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
export function openListMenu(ctx: QxViewContext, ev: MouseEvent | { x: number; y: number }, l: ListInfo, rowIds?: string[], title = false) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(() => ctx.openContextAddModal({ defaultList: l.name })));
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(menuShortcut(tr("view.paste"), "Mod+V")).setIcon("clipboard-paste").onClick(() => void pasteFromClipboard(ctx, { card: { list: l.name } })));
  if (rowIds) {
    menu.addSeparator();
    addSelectAllItem(ctx, menu, rowIds, title);
  }
  menu.addSeparator();
  addListEntries(ctx, menu, l, "target" in ev ? railRowOf(ev) : null);
  showMenu(menu, ev);
}

/** "Pin to favorites" or "Unpin from favorites", which keeps the sidebar entry `railRow` in its place on the screen */
function addPinItem(ctx: QxViewContext, menu: Menu, railRow: HTMLElement | null, pinned: boolean, toggle: () => Promise<void>) {
  menu.addItem((m) =>
    m
      .setTitle(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"))
      .setIcon(pinned ? "pin-off" : "pin")
      .onClick(() => {
        anchorRailRow(ctx, railRow);
        void toggle();
      })
  );
}

/**
 * "Show …" and "Hide …" after a separator in the menu of a sidebar entry, on phones and tablets only: they do what
 * Shift+click and Ctrl+click on the entry do with a keyboard
 */
// @tg: implements:: [[openspec:sidebar#Show and hide in the menus on phones and tablets]]
function addShowHideItems(menu: Menu, titles: { show: string; hide: string }, isOn: (negated: boolean) => boolean, toggle: (negated: boolean) => void) {
  if (!Platform.isMobile) return;
  menu.addSeparator();
  for (const negated of [false, true]) {
    menu.addItem((m) =>
      m
        .setTitle(negated ? titles.hide : titles.show)
        .setIcon(negated ? "funnel-minus" : "funnel-plus")
        .setChecked(isOn(negated))
        .onClick(() => toggle(negated))
    );
  }
}

/** "Show …" and "Hide …" for a list or tag of the sidebar */
function addRailFilterItems(ctx: QxViewContext, menu: Menu, kind: "list" | "tag", value: string) {
  const titles =
    kind === "list" ? { show: tr("view.showTasksFromList"), hide: tr("view.hideTasksFromList") } : { show: tr("view.showTasksWithTag"), hide: tr("view.hideTasksWithTag") };
  addShowHideItems(
    menu,
    titles,
    (negated) => hasFilter(ctx, { kind, value, negated }),
    (negated) => toggleRailFilter(ctx, { kind, value, negated })
  );
}

/** The entries of a list's menu that change the list itself; `railRow`: the sidebar entry the menu belongs to, if any */
// @tg: implements:: [[openspec:task-lists#List menu]]
export function addListEntries(ctx: QxViewContext, menu: Menu, l: ListInfo, railRow: HTMLElement | null = null) {
  menu.addItem((m) => m.setTitle(tr("view.editList")).setIcon("pencil").onClick(() => openListDialog(ctx, l.name)));
  menu.addItem((m) => m.setTitle(tr("view.moveUpLeft")).setIcon("arrow-up").onClick(() => ctx.store.moveList(l.name, -1)));
  menu.addItem((m) => m.setTitle(tr("view.moveDownRight")).setIcon("arrow-down").onClick(() => ctx.store.moveList(l.name, 1)));
  const pinned = ctx.store.isListPinned(l.name);
  addPinItem(ctx, menu, railRow, pinned, () => ctx.store.setListPinned(l.name, !pinned));
  menu.addItem((m) => m.setTitle(tr("templates.saveAsTemplate")).setIcon("layout-template").onClick(() => promptSaveListTemplate(ctx.app, ctx.store, l)));
  if (hostSupports("openNotes")) menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => ctx.openFile(l.path)));
  if (railRow) addRailFilterItems(ctx, menu, "list", l.name);
  menu.addSeparator();
  menu.addItem((m) =>
    m.setTitle(tr("common.deleteList")).setIcon("trash-2").onClick(() => {
      new ConfirmModal(ctx.app, {
        title: tr("common.deleteList"),
        message: tr("view.deleteTheListAndItsTasks", { count: l.tasks.length, name: l.name }),
        confirmText: tr("common.delete"),
        danger: true,
        onConfirm: async () => {
          // Asked before: once the list is gone, the board of a single list turns to the first one that is left
          const shown = showsList(ctx, l.name);
          if (await ctx.store.deleteList(l.name)) followListInFilters(ctx, l.name, null);
          if (ctx.activeListName === l.name) ctx.activeListName = null;
          if (shown) ctx.section = "all";
          new Notice(tr("view.deletedList", { name: l.name }));
        },
      }).open();
    })
  );
}

/** The name prompt of the sidebar's `+` and the kanban board's "New list" column, with the list templates */
// @tg: implements:: [[openspec:task-lists#Creating lists]]
export function promptNewList(ctx: QxViewContext) {
  void promptNewListWithTemplates(ctx.app, ctx.store);
}

/** Whether the list's own page is shown */
const showsList = (ctx: QxViewContext, name: string) => ctx.section === "single-list" && ctx.activeListName === name;

/** Open the "Edit list" dialog of the list named `name` */
export function openListDialog(ctx: QxViewContext, name: string) {
  openListDialogFrom(ctx, name, () => [ctx]);
}

/** The same dialog opened from any row host; `views`: the open Quiet Tasks views, which follow a new name */
export function openListDialogFrom(host: TaskHost, name: string, views: () => QxViewContext[]) {
  new ListAppearanceModal(host.app, host.store, name, (to) => renameShownList(host, views(), name, to)).open();
}

/**
 * Rename a list and let the views follow: their filters, the open page and the list new tasks go to. `input` is the name as
 * typed; returns the name the list has now, or null, after a notice, if it can't have that name
 */
// @tg: implements:: [[openspec:task-lists#Renaming lists]]
async function renameShownList(host: TaskHost, views: QxViewContext[], oldName: string, input: string): Promise<string | null> {
  const name = cleanListName(input);
  if (!name) {
    new Notice(tr("view.listNeedsName"));
    return null;
  }
  if (name === oldName) return name;
  // Asked before: once the old name is gone, the board of a single list turns to the first list
  const showing = views.filter((ctx) => ctx.activeListName === oldName);
  if (host.store.list(name) || !(await host.store.renameList(oldName, name))) {
    new Notice(tr("common.aListNamedAlreadyExists", { name }));
    return null;
  }
  for (const ctx of views) followListInFilters(ctx, oldName, name);
  for (const ctx of showing) ctx.activeListName = name;
  for (const ctx of new Set<TaskHost>([host, ...views])) if (ctx.lastAddList === oldName) ctx.lastAddList = name;
  new Notice(tr("view.renamedTo", { name }));
  return name;
}

/** The menu of a folder in "My lists"; `folder`: its path relative to the task folder */
// @tg: implements:: [[openspec:sidebar#Folder menu]]
export function openFolderMenu(ctx: QxViewContext, at: MouseEvent | { x: number; y: number }, folder: string) {
  const menu = new Menu();
  menu.addItem((m) =>
    m
      .setTitle(tr("view.addList"))
      .setIcon("plus")
      // The new list can be in a collapsed folder
      .onClick(() => void promptNewListWithTemplates(ctx.app, ctx.store, (name) => revealRailList(ctx, name), folder))
  );
  menu.addSeparator();
  const targets = moveTargets(ctx, folder);
  if (targets.length) menu.addItem((m) => m.setTitle(tr("view.moveFolder")).setIcon("folder-input").onClick(() => promptMoveFolder(ctx, folder, targets)));
  menu.addItem((m) => m.setTitle(tr("view.renameFolder")).setIcon("pencil").onClick(() => promptRenameFolder(ctx, folder)));
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.deleteFolder")).setIcon("trash-2").onClick(() => confirmDeleteFolder(ctx, folder)));
  showMenu(menu, at);
}

/** The folders the folder can move to: not those in it, nor the one it is in. "" is the top level */
function moveTargets(ctx: QxViewContext, folder: string): string[] {
  const parent = folder.split("/").slice(0, -1).join("/");
  return ["", ...foldersOf(ctx.store.lists.map((l) => l.name))].filter((f) => f !== parent && !`${f}/`.startsWith(`${folder}/`));
}

// @tg: implements:: [[openspec:task-lists#Moving folders]]
function promptMoveFolder(ctx: QxViewContext, folder: string, targets: string[]) {
  new FolderPickerModal(ctx.app, targets, async (target) => {
    const name = listTitle(folder);
    const to = target ? `${target}/${name}` : name;
    if (!(await changeFolder(ctx, folder, to))) return;
    // In sight also if the folder it is in now was collapsed
    for (const above of foldersOf([to])) ctx.collapsedListFolders.delete(above);
    new Notice(target ? tr("view.movedFolder", { name, folder: target }) : tr("view.movedFolderToTop", { name }));
  }).open();
}

/** Ask for the folder's new name; where it is stays as it is */
function promptRenameFolder(ctx: QxViewContext, folder: string) {
  new TextPromptModal(ctx.app, {
    title: tr("view.renameFolder"),
    initial: listTitle(folder),
    onSubmit: async (input) => {
      const name = cleanFolderName(input);
      if (!name) new Notice(tr("view.folderNeedsName"));
      else if (await changeFolder(ctx, folder, [...folder.split("/").slice(0, -1), name].join("/"))) new Notice(tr("view.renamedTo", { name }));
    },
  }).open();
}

// @tg: implements:: [[openspec:task-lists#Deleting folders]]
function confirmDeleteFolder(ctx: QxViewContext, folder: string) {
  const inFolder = () => ctx.store.lists.filter((l) => l.name.startsWith(`${folder}/`));
  const lists = tr("view.listsCount", { count: inFolder().length });
  const tasks = tr("activity.tasksCount", { count: inFolder().reduce((sum, l) => sum + l.tasks.length, 0) });
  new ConfirmModal(ctx.app, {
    title: tr("view.deleteFolder"),
    message: tr("view.deleteTheFolder", { name: folder, lists, tasks }),
    confirmText: tr("common.delete"),
    danger: true,
    onConfirm: async () => {
      // Asked before: once the lists are gone, the board of a single list turns to the first one that is left
      const names = inFolder().map((l) => l.name);
      const shown = names.some((name) => showsList(ctx, name));
      try {
        if (!(await ctx.store.deleteFolder(folder))) return;
      } catch (e) {
        new Notice(tr("view.folderFailed", { name: folder, error: e instanceof Error ? e.message : String(e) }));
        return;
      }
      for (const name of names) followListInFilters(ctx, name, null);
      if (ctx.activeListName && names.includes(ctx.activeListName)) ctx.activeListName = null;
      if (shown) ctx.section = "all";
      new Notice(tr("view.deletedList", { name: folder }));
    },
  }).open();
}

/** Rename or move a folder of lists and let the view follow. Returns whether it has the new path now; if that failed, a notice tells why */
// @tg: implements:: [[openspec:task-lists#Renaming folders]]
// @tg: implements:: [[openspec:task-lists#Moving folders]]
async function changeFolder(ctx: QxViewContext, from: string, to: string): Promise<boolean> {
  if (from === to) return false;
  // Asked before: once the old name is gone, the board of a single list turns to the first list
  const shown = ctx.activeListName;
  try {
    if (!(await ctx.store.renameFolder(from, to))) {
      new Notice(tr("view.folderExists", { name: to }));
      return false;
    }
  } catch (e) {
    new Notice(tr("view.folderFailed", { name: from, error: e instanceof Error ? e.message : String(e) }));
    return false;
  }
  const rename = (name: string) => movedList(name, from, to);
  renameListsInFilters(ctx, rename);
  if (shown) ctx.activeListName = rename(shown);
  if (ctx.lastAddList) ctx.lastAddList = rename(ctx.lastAddList);
  for (const path of [...ctx.collapsedListFolders]) {
    const now = movedPath(path, from, to);
    if (now === path) continue;
    ctx.collapsedListFolders.delete(path);
    ctx.collapsedListFolders.add(now);
  }
  return true;
}

export function openTagMenu(ctx: QxViewContext, ev: MouseEvent, tag: string) {
  const menu = new Menu();
  const railRow = railRowOf(ev);
  const pinned = ctx.store.isTagPinned(tag);
  addPinItem(ctx, menu, railRow, pinned, () => ctx.store.setTagPinned(tag, !pinned));
  addRailFilterItems(ctx, menu, "tag", tag);
  menu.showAtMouseEvent(ev);
}

const railSortLabel = (sort: RailSort) => (sort === "manual" ? tr("common.manual") : sort === "name" ? tr("view.sortAlphabetically") : tr("view.sortByTaskCount"));

/** The menu of the heading of "My contexts", "My lists" or "Tags": the heading's buttons as entries, with every sort order at once */
// @tg: implements:: [[openspec:sidebar#Group heading menus]]
export function openRailGroupMenu(ctx: QxViewContext, at: MouseEvent | { x: number; y: number }, key: SortedRailGroup) {
  const menu = new Menu();
  if (key === "contexts") menu.addItem((m) => m.setTitle(tr("view.newContext")).setIcon("plus").onClick(() => openContextDialog(ctx, null)));
  if (key === "lists") menu.addItem((m) => m.setTitle(tr("common.newList")).setIcon("plus").onClick(() => promptNewList(ctx)));
  // Without contexts there is nothing to sort, and the heading has no sort button either
  if (key !== "contexts" || ctx.store.getSettings().contexts?.length) {
    if (key !== "tags") menu.addSeparator();
    menu.addItem((m) => makeLabel(m, tr("view.sortMode")));
    const current = railSort(ctx, key);
    for (const sort of RAIL_SORTS[key].sorts) {
      menu.addItem((m) => m.setTitle(railSortLabel(sort)).setIcon(railSortIcon(sort)).setChecked(sort === current).onClick(() => void setRailSort(ctx, key, sort)));
    }
  }
  if (key !== "contexts") {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.showListsAsTree")).setIcon("folder-tree").setChecked(isRailTree(ctx, key)).onClick(() => void toggleRailTree(ctx, key)));
  }
  showMenu(menu, at);
}

/** Open the "New context" dialog (`name` null) or the "Edit context" dialog of the context named `name` */
export function openContextDialog(ctx: QxViewContext, name: string | null) {
  new ContextModal(ctx.app, ctx.store, name, async () => {
    await ctx.saveSettings();
    ctx.refresh();
  }).open();
}

/** "New task" for the context named `name`: with its default list, if that exists, and one of its tags */
// @tg: implements:: [[openspec:contexts#New task in a context]]
function addTaskInContext(ctx: QxViewContext, name: string) {
  const context = findContext(ctx.store.getSettings().contexts, name) ?? undefined;
  const list = context?.defaultList;
  ctx.openContextAddModal({ defaultList: list && ctx.store.list(list) ? list : null, context });
}

// @tg: implements:: [[openspec:contexts#Context menu]]
export function openContextMenu(ctx: QxViewContext, ev: MouseEvent, name: string) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(() => addTaskInContext(ctx, name)));
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editContext")).setIcon("pencil").onClick(() => openContextDialog(ctx, name)));
  // As in the menu of a list, but only while the contexts are shown in the order these change
  if ((ctx.store.getSettings().contextSort ?? "manual") === "manual") {
    const move = async (delta: number) => {
      const s = ctx.store.getSettings();
      const to = s.contexts[s.contexts.findIndex((c) => c.name === name) + delta];
      if (!to) return;
      moveContext(s, name, to.name);
      await ctx.saveSettings();
      ctx.refresh();
    };
    menu.addItem((m) => m.setTitle(tr("view.moveUp")).setIcon("arrow-up").onClick(() => void move(-1)));
    menu.addItem((m) => m.setTitle(tr("view.moveDown")).setIcon("arrow-down").onClick(() => void move(1)));
  }
  const filter = (negated: boolean): ContextFilter => ({ kind: "context", name, negated });
  addShowHideItems(
    menu,
    { show: tr("view.showTasksInContext"), hide: tr("view.hideTasksInContext") },
    (negated) => ctx.chosenContexts().some((f) => sameContextChoice(f, filter(negated)) && f.negated === negated),
    (negated) => {
      ctx.mobileNavOpen = false;
      void ctx.toggleContextFilter(filter(negated));
    }
  );
  menu.addSeparator();
  menu.addItem((m) =>
    m.setTitle(tr("view.deleteContext")).setIcon("trash-2").onClick(() => {
      new ConfirmModal(ctx.app, {
        title: tr("view.deleteContext"),
        message: tr("view.deleteTheContext", { name }),
        confirmText: tr("common.delete"),
        danger: true,
        onConfirm: async () => {
          deleteContext(ctx.store.getSettings(), name);
          await ctx.saveSettings();
          ctx.refresh();
        },
      }).open();
    })
  );
  menu.showAtMouseEvent(ev);
}
