// Sidebar lists: the list tree with folders, list context menu, creating and renaming lists
import { Menu, Notice, setIcon } from "obsidian";
import { tr } from "../../i18n";
import { ListAppearanceModal } from "../modals/appearance";
import { ConfirmModal } from "../modals/confirm";
import { TextPromptModal } from "../modals/prompt";
import type { RailGroupKey } from "../../settings";
import type { ListInfo } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { Rail } from "./rail";
import { RailSearchBox } from "./search";
import { RailFavorites } from "./favorites";

export class RailLists {
  /** "My lists": shows all lists flat, or as a tree by the subfolder path in the list name; filtered by the input in the search box */
  static render(ctx: ShixuViewContext, el: HTMLElement) {
    const lists = ctx.store.lists.filter((l) => RailSearchBox.matches(ctx, "lists", l.name));
    if (!lists.length && ctx.railSearch.lists.query) {
      RailSearchBox.renderNoMatch(ctx, el, tr("view.noMatchingLists"));
      return;
    }
    if (!ctx.store.getSettings().listTreeView) {
      for (const l of lists) RailLists.renderItem(ctx, el, l, l.name, 0);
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
          RailLists.renderItem(ctx, el, child, child.name.slice(child.name.lastIndexOf("/") + 1), depth);
          continue;
        }
        const collapsed = !ctx.railSearch.lists.query && ctx.collapsedListFolders.has(child.path);
        const row = el.createDiv("sx-rail-item sx-rail-folder-item");
        row.title = child.path;
        const left = row.createDiv("sx-rail-left");
        left.style.setProperty("--sx-depth", String(depth));
        setIcon(left.createSpan("sx-rail-icon"), collapsed ? "chevron-right" : "chevron-down");
        left.createSpan("sx-rail-label").setText(child.name);
        const cnt = openCount(child);
        if (cnt > 0) row.createSpan("sx-rail-badge").setText(String(cnt));
        row.addEventListener("click", () => {
          if (collapsed) ctx.collapsedListFolders.delete(child.path);
          else ctx.collapsedListFolders.add(child.path);
          ctx.render();
        });
        if (!collapsed) renderNode(child, depth + 1);
      }
    };
    renderNode(root, 0);
  }

  /** A list entry in the sidebar: click to open, context menu, drag to reorder, and accept dropped tasks */
  static renderItem(ctx: ShixuViewContext, el: HTMLElement, l: ListInfo, label: string, depth: number, group: RailGroupKey = "lists") {
    const isAct = ctx.section === "single-list" && ctx.activeListName === l.name;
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
        await ctx.store.reorderList(fromList, l.name);
        return;
      }
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId) {
        ev.preventDefault();
        await ctx.store.moveTask(taskId, l.name);
        new Notice(tr("view.movedToList", { name: l.name }));
      }

    })();
  });

    const left = item.createDiv("sx-rail-left");
    left.style.setProperty("--sx-depth", String(depth));
    if (depth > 0) item.title = l.name;
    const ic = left.createSpan("sx-list-ic sx-list-ic-xs c-" + ctx.store.colorOf(l.name));
    setIcon(ic, ctx.store.iconOf(l.name));
    ic.title = tr("common.iconColor");
    ic.addEventListener("click", (ev) => {
      ev.stopPropagation();
      new ListAppearanceModal(ctx.app, ctx.store, l.name).open();
    });
    left.createSpan("sx-rail-label").setText(label);
    const openCnt = l.tasks.filter((t) => t.status === " ").length;
    const trail = item.createSpan("sx-rail-trail");
    const listPinned = ctx.store.isListPinned(l.name);
    RailFavorites.renderPinButton(ctx, item, trail, listPinned, () => ctx.store.setListPinned(l.name, !listPinned));
    const slot = trail.createSpan("sx-rail-slot");
    if (openCnt > 0) slot.createSpan("sx-rail-badge").setText(String(openCnt));
    const moreBtn = slot.createEl("button", { cls: "sx-rail-more clickable-icon" });
    setIcon(moreBtn, "ellipsis");
    moreBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      RailLists.openMenu(ctx, ev, l);
    });

    item.addEventListener("click", () => {
    void (async () => {
      if (ctx.pendingMemoFlush) {
        await ctx.pendingMemoFlush();
        ctx.pendingMemoFlush = null;
      }
      ctx.mobileNavOpen = false;
      ctx.activeListName = l.name;
      ctx.section = "single-list";
      ctx.render();

    })();
  });
    item.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      RailLists.openMenu(ctx, ev, l);
    });
  }

  static openMenu(ctx: ShixuViewContext, ev: MouseEvent, l: ListInfo) {
    const railRow = Rail.rowOf(ctx, ev);
    const menu = new Menu();
    menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(() => ctx.openContextAddModal({ defaultList: l.name })));
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("common.iconColor")).setIcon("palette").onClick(() => new ListAppearanceModal(ctx.app, ctx.store, l.name).open()));
    menu.addItem((m) => m.setTitle(tr("view.renameList")).setIcon("pencil").onClick(() => RailLists.promptRename(ctx, l.name)));
    menu.addItem((m) => m.setTitle(tr("view.moveUpLeft")).setIcon("arrow-up").onClick(() => ctx.store.moveList(l.name, -1)));
    menu.addItem((m) => m.setTitle(tr("view.moveDownRight")).setIcon("arrow-down").onClick(() => ctx.store.moveList(l.name, 1)));
    const pinned = ctx.store.isListPinned(l.name);
    menu.addItem((m) =>
      m
        .setTitle(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"))
        .setIcon(pinned ? "pin-off" : "pin")
        .onClick(() => {
          Rail.anchorRow(ctx, railRow);
          void ctx.store.setListPinned(l.name, !pinned);
        })
    );
    menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => ctx.openFile(l.path)));
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(tr("common.deleteList")).setIcon("trash-2").onClick(() => {
        new ConfirmModal(ctx.app, {
          title: tr("common.deleteList"),
          message: tr("view.deleteTheListAndItsTasks", { count: l.tasks.length, name: l.name }),
          confirmText: tr("common.delete"),
          danger: true,
          onConfirm: async () => {
            await ctx.store.deleteList(l.name);
            if (ctx.activeListName === l.name) {
              ctx.activeListName = null;
              ctx.section = "list";
            }
            new Notice(tr("view.deletedList", { name: l.name }));
          },
        }).open();
      })
    );
    menu.showAtMouseEvent(ev);
  }

  static promptNew(ctx: ShixuViewContext) {
    new TextPromptModal(ctx.app, {
      title: tr("common.newList"),
      onSubmit: async (name) => {
        if (ctx.store.list(name)) {
          new Notice(tr("common.aListNamedAlreadyExists", { name }));
          return;
        }
        await ctx.store.addList(name);
        new Notice(tr("view.createdList", { name }));
      },
    }).open();
  }

  private static promptRename(ctx: ShixuViewContext, oldName: string) {
    new TextPromptModal(ctx.app, {
      title: tr("view.renameTitle", { oldName }),
      initial: oldName,
      onSubmit: async (name) => {
        if (name === oldName) return;
        if (ctx.store.list(name)) {
          new Notice(tr("common.aListNamedAlreadyExists", { name }));
          return;
        }
        await ctx.store.renameList(oldName, name);
        if (ctx.activeListName === oldName) ctx.activeListName = name;
        if (ctx.quadListFilter === oldName) ctx.quadListFilter = name;
        if (ctx.lastAddList === oldName) ctx.lastAddList = name;
        new Notice(tr("view.renamedTo", { name }));
      },
    }).open();
  }
}

