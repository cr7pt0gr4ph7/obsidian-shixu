// Sidebar lists: the list tree with folders, list context menu, creating and renaming lists
import { Menu, Notice, setIcon } from "obsidian";
import { tr } from "../../../i18n";
import { ListAppearanceModal } from "../../modals/appearance";
import { ConfirmModal } from "../../modals/confirm";
import { TextPromptModal } from "../../modals/prompt";
import type { RailGroupKey } from "../../../settings";
import type { ListInfo } from "../../../store";
import type { ShixuView } from "../../view";
import { anchorRailRow, railRowOf } from "./rail";
import { railSearchMatches, renderRailNoMatch } from "./search";
import { renderRailPinButton } from "./favorites";

/** "My lists": shows all lists flat, or as a tree by the subfolder path in the list name; filtered by the input in the search box */
export function renderRailLists(view: ShixuView, el: HTMLElement) {
  const lists = view.store.lists.filter((l) => railSearchMatches(view, "lists", l.name));
  if (!lists.length && view.railSearch.lists.query) {
    renderRailNoMatch(view, el, tr("view.noMatchingLists"));
    return;
  }
  if (!view.store.getSettings().listTreeView) {
    for (const l of lists) renderRailListItem(view, el, l, l.name, 0);
    return;
  }

  // Build the tree in list order; within one level lists come before folders, and folders are ordered by their first list
  interface FolderNode {
    path: string;
    name: string;
    children: (FolderNode | ListInfo)[];
    folders: Map<string, FolderNode>;
  }
  const root: FolderNode = { path: "", name: "", children: [], folders: new Map() };
  for (const l of lists) {
    const segments = l.name.split("/");
    let node = root;
    for (const seg of segments.slice(0, -1)) {
      let child = node.folders.get(seg);
      if (!child) {
        child = { path: node.path ? `${node.path}/${seg}` : seg, name: seg, children: [], folders: new Map() };
        node.folders.set(seg, child);
        node.children.push(child);
      }
      node = child;
    }
    node.children.push(l);
  }

  const openCount = (node: FolderNode): number =>
    node.children.reduce((n, c) => n + ("folders" in c ? openCount(c) : c.tasks.filter((t) => t.status === " ").length), 0);

  const renderNode = (node: FolderNode, depth: number) => {
    const lists = node.children.filter((c): c is ListInfo => !("folders" in c));
    const folders = node.children.filter((c): c is FolderNode => "folders" in c);
    for (const child of [...lists, ...folders]) {
      if (!("folders" in child)) {
        renderRailListItem(view, el, child, child.name.slice(child.name.lastIndexOf("/") + 1), depth);
        continue;
      }
      const collapsed = !view.railSearch.lists.query && view.collapsedListFolders.has(child.path);
      const row = el.createDiv("sx-rail-item sx-rail-folder-item");
      row.title = child.path;
      const left = row.createDiv("sx-rail-left");
      left.style.setProperty("--sx-depth", String(depth));
      setIcon(left.createSpan("sx-rail-icon"), collapsed ? "chevron-right" : "chevron-down");
      left.createSpan("sx-rail-label").setText(child.name);
      const cnt = openCount(child);
      if (cnt > 0) row.createSpan("sx-rail-badge").setText(String(cnt));
      row.addEventListener("click", () => {
        if (collapsed) view.collapsedListFolders.delete(child.path);
        else view.collapsedListFolders.add(child.path);
        view.render();
      });
      if (!collapsed) renderNode(child, depth + 1);
    }
  };
  renderNode(root, 0);
}

/** A list entry in the sidebar: click to open, context menu, drag to reorder, and accept dropped tasks */
export function renderRailListItem(view: ShixuView, el: HTMLElement, l: ListInfo, label: string, depth: number, group: RailGroupKey = "lists") {
  const isAct = view.section === "single-list" && view.activeListName === l.name;
  const item = el.createDiv("sx-rail-item sx-rail-list-item" + (isAct ? " is-active" : ""));
  item.dataset.railKey = `${group}:list:${l.name}`;
  item.draggable = true;

  // Drag to reorder lists in the sidebar
  item.addEventListener("dragstart", (ev) => {
    ev.dataTransfer?.setData("text/shixu-col", l.name);
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
    item.classList.add("is-dragging");
  });
  item.addEventListener("dragend", () => {
    item.classList.remove("is-dragging");
    el.querySelectorAll(".is-drop-before, .is-drag-over").forEach((x) => x.classList.remove("is-drop-before", "is-drag-over"));
  });
  item.addEventListener("dragover", (ev) => {
    if (ev.dataTransfer?.types.includes("text/shixu-col")) {
      ev.preventDefault();
      item.classList.add("is-drop-before");
    } else if (ev.dataTransfer?.types.includes("text/shixu-task")) {
      ev.preventDefault();
      item.classList.add("is-drag-over");
    }
  });
  item.addEventListener("dragleave", () => {
    item.classList.remove("is-drop-before");
    item.classList.remove("is-drag-over");
  });
  item.addEventListener("drop", (ev) => {
  void (async () => {
    item.classList.remove("is-drop-before");
    item.classList.remove("is-drag-over");
    const fromList = ev.dataTransfer?.getData("text/shixu-col");
    if (fromList && fromList !== l.name) {
      ev.preventDefault();
      await view.store.reorderList(fromList, l.name);
      return;
    }
    const taskId = ev.dataTransfer?.getData("text/shixu-task");
    if (taskId) {
      ev.preventDefault();
      await view.store.moveTask(taskId, l.name);
      new Notice(tr("view.movedToList", { name: l.name }));
    }

  })();
});

  const left = item.createDiv("sx-rail-left");
  left.style.setProperty("--sx-depth", String(depth));
  if (depth > 0) item.title = l.name;
  const ic = left.createSpan("sx-list-ic sx-list-ic-xs c-" + view.store.colorOf(l.name));
  setIcon(ic, view.store.iconOf(l.name));
  ic.title = tr("common.iconColor");
  ic.addEventListener("click", (ev) => {
    ev.stopPropagation();
    new ListAppearanceModal(view.app, view.store, l.name).open();
  });
  left.createSpan("sx-rail-label").setText(label);
  const openCnt = l.tasks.filter((t) => t.status === " ").length;
  const trail = item.createSpan("sx-rail-trail");
  const listPinned = view.store.isListPinned(l.name);
  renderRailPinButton(view, item, trail, listPinned, () => view.store.setListPinned(l.name, !listPinned));
  const slot = trail.createSpan("sx-rail-slot");
  if (openCnt > 0) slot.createSpan("sx-rail-badge").setText(String(openCnt));
  const moreBtn = slot.createEl("button", { cls: "sx-rail-more clickable-icon" });
  setIcon(moreBtn, "ellipsis");
  moreBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openListMenu(view, ev, l);
  });

  item.addEventListener("click", () => {
  void (async () => {
    if (view.pendingMemoFlush) {
      await view.pendingMemoFlush();
      view.pendingMemoFlush = null;
    }
    view.mobileNavOpen = false;
    view.activeListName = l.name;
    view.section = "single-list";
    view.render();

  })();
});
  item.addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    openListMenu(view, ev, l);
  });
}

export function openListMenu(view: ShixuView, ev: MouseEvent, l: ListInfo) {
  const railRow = railRowOf(view, ev);
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(() => view.openContextAddModal({ defaultList: l.name })));
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("common.iconColor")).setIcon("palette").onClick(() => new ListAppearanceModal(view.app, view.store, l.name).open()));
  menu.addItem((m) => m.setTitle(tr("view.renameList")).setIcon("pencil").onClick(() => promptRenameList(view, l.name)));
  menu.addItem((m) => m.setTitle(tr("view.moveUpLeft")).setIcon("arrow-up").onClick(() => view.store.moveList(l.name, -1)));
  menu.addItem((m) => m.setTitle(tr("view.moveDownRight")).setIcon("arrow-down").onClick(() => view.store.moveList(l.name, 1)));
  const pinned = view.store.isListPinned(l.name);
  menu.addItem((m) =>
    m
      .setTitle(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"))
      .setIcon(pinned ? "pin-off" : "pin")
      .onClick(() => {
        anchorRailRow(view, railRow);
        void view.store.setListPinned(l.name, !pinned);
      })
  );
  menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => view.openFile(l.path)));
  menu.addSeparator();
  menu.addItem((m) =>
    m.setTitle(tr("common.deleteList")).setIcon("trash-2").onClick(() => {
      new ConfirmModal(view.app, {
        title: tr("common.deleteList"),
        message: tr("view.deleteTheListAndItsTasks", { count: l.tasks.length, name: l.name }),
        confirmText: tr("common.delete"),
        danger: true,
        onConfirm: async () => {
          await view.store.deleteList(l.name);
          if (view.activeListName === l.name) {
            view.activeListName = null;
            view.section = "list";
          }
          new Notice(tr("view.deletedList", { name: l.name }));
        },
      }).open();
    })
  );
  menu.showAtMouseEvent(ev);
}

export function promptNewList(view: ShixuView) {
  new TextPromptModal(view.app, {
    title: tr("common.newList"),
    onSubmit: async (name) => {
      if (view.store.list(name)) {
        new Notice(tr("common.aListNamedAlreadyExists", { name }));
        return;
      }
      await view.store.addList(name);
      new Notice(tr("view.createdList", { name }));
    },
  }).open();
}

export function promptRenameList(view: ShixuView, oldName: string) {
  new TextPromptModal(view.app, {
    title: tr("view.renameTitle", { oldName }),
    initial: oldName,
    onSubmit: async (name) => {
      if (name === oldName) return;
      if (view.store.list(name)) {
        new Notice(tr("common.aListNamedAlreadyExists", { name }));
        return;
      }
      await view.store.renameList(oldName, name);
      if (view.activeListName === oldName) view.activeListName = name;
      if (view.quadListFilter === oldName) view.quadListFilter = name;
      if (view.lastAddList === oldName) view.lastAddList = name;
      new Notice(tr("view.renamedTo", { name }));
    },
  }).open();
}
