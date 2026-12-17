// List boards ("All" and single lists): focused list mode (default) or multi-column kanban mode
import { setIcon } from "obsidian";
import { tr } from "../../i18n";
import { ListAppearanceModal } from "../modals/appearance";
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { TaskDragDrop } from "../task/dragDrop";
import { colCount, renderEmpty, addSectionAddButton } from "../widgets";
import { TaskGroup } from "../task/group";
import { RailLists } from "../rail/lists";
import { matchesQuery, matchesQuickFilter } from "../filters";

export class ListBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    if (ListBoards.renderNoPinned(ctx, board)) return;
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "all:list";

    for (const l of ListBoards.lists(ctx)) {
      const ordered = ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => ListBoards.isVisible(ctx, r.task, l.name));
      const openCount = ordered.filter((r) => r.task.status === " ").length;
      if ((ctx.query || ctx.activeTag || (ctx.quickFilter !== "all" && ctx.quickFilter !== "favorites")) && !ordered.length) continue;

      const sec = wrap.createDiv("sx-list-section");
      sec.dataset.list = l.name;
      TaskDragDrop.bindListTarget(ctx, sec, l.name);

      const collapsed = ctx.collapsedGroups.has(`all:${l.name}`);
      const head = sec.createDiv("sx-list-sec-head");
      const chev = head.createSpan("sx-agenda-chev");
      setIcon(chev, collapsed ? "chevron-right" : "chevron-down");

      const ic = head.createSpan("sx-list-ic c-" + ctx.store.colorOf(l.name));
      setIcon(ic, ctx.store.iconOf(l.name));
      ic.addEventListener("click", (ev) => {
        ev.stopPropagation();
        new ListAppearanceModal(ctx.app, ctx.store, l.name).open();
      });

      head.createSpan("sx-col-name").setText(l.name);
      colCount(head, openCount);

      addSectionAddButton(head, tr("common.newTaskIn", { name: l.name }), () =>
        ctx.openContextAddModal({ defaultList: l.name })
      );

      const more = head.createSpan("sx-col-more");
      setIcon(more, "ellipsis");
      more.addEventListener("click", (ev) => {
        ev.stopPropagation();
        RailLists.openMenu(ctx, ev, l);
      });

      head.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        RailLists.openMenu(ctx, ev, l);
      });

      head.addEventListener("click", () => {
        if (ctx.collapsedGroups.has(`all:${l.name}`)) ctx.collapsedGroups.delete(`all:${l.name}`);
        else ctx.collapsedGroups.add(`all:${l.name}`);
        ctx.render();
      });

      if (!collapsed) {
        const body = sec.createDiv("sx-list-sec-body");
        TaskGroup.render(ctx, body, ordered, `all:${l.name}`, l.name);
      }
    }
  }
}

export class SingleListBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const l = (ctx.activeListName && ctx.store.list(ctx.activeListName)) || ctx.store.lists[0];
    if (!l) return;
    ctx.activeListName = l.name;

    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = `single:${l.name}`;

    const card = wrap.createDiv("sx-list-section");
    card.dataset.list = l.name;

    const ordered = ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => ListBoards.isVisible(ctx, r.task, l.name));
    const body = card.createDiv("sx-list-sec-body");
    TaskGroup.render(ctx, body, ordered, `single:${l.name}`, l.name);
  }
}

export class KanbanBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    if (ListBoards.renderNoPinned(ctx, board)) return;
    // Summary column
    const allItems: { list: ListInfo; task: TaskNode }[] = [];
    const lists = ListBoards.lists(ctx);
    for (const l of lists) {
      for (const t of l.tasks) {
        if (ListBoards.isVisible(ctx, t)) allItems.push({ list: l, task: t });
      }
    }
    const sortedAll = ctx.sortRows(allItems);
    const allCol = board.createDiv("sx-col sx-col-all");
    const allHead = allCol.createDiv("sx-col-head");
    setIcon(allHead.createSpan("sx-col-head-ic"), "layers");
    allHead.createSpan("sx-col-name").setText(tr("common.all"));
    colCount(allHead, sortedAll.filter((it) => it.task.status === " ").length);
    const allBody = allCol.createDiv("sx-col-body");
    allBody.dataset.scrollKey = "col:__all__";
    TaskGroup.render(ctx, allBody, sortedAll, "col:__all__");

    for (const l of lists) {
      const col = board.createDiv("sx-col");
      col.dataset.list = l.name;
      TaskDragDrop.bindListTarget(ctx, col, l.name);

      const head = col.createDiv("sx-col-head");
      head.draggable = true;
      TaskDragDrop.bindColumn(ctx, head, col, l.name);

      const iconBadge = head.createSpan("sx-list-ic c-" + ctx.store.colorOf(l.name));
      setIcon(iconBadge, ctx.store.iconOf(l.name));
      iconBadge.addEventListener("click", (ev) => {
        ev.stopPropagation();
        new ListAppearanceModal(ctx.app, ctx.store, l.name).open();
      });

      head.createSpan("sx-col-name").setText(l.name);
      const ordered = ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => ListBoards.isVisible(ctx, r.task));
      colCount(head, ordered.filter((r) => r.task.status === " ").length);

      addSectionAddButton(head, tr("common.newTaskIn", { name: l.name }), () =>
        ctx.openContextAddModal({ defaultList: l.name })
      );

      const more = head.createSpan("sx-col-more");
      setIcon(more, "ellipsis");
      more.addEventListener("click", (ev) => {
        ev.stopPropagation();
        RailLists.openMenu(ctx, ev, l);
      });

      const listEl = col.createDiv("sx-col-body");
      listEl.dataset.scrollKey = `col:${l.name}`;
      TaskGroup.render(ctx, listEl, ordered, `col:${l.name}`, l.name);
    }

    const addCol = board.createDiv("sx-col sx-col-add");
    setIcon(addCol.createSpan("sx-add-ic"), "plus");
    addCol.createSpan().setText(tr("common.newList"));
    addCol.addEventListener("click", () => RailLists.promptNew(ctx));
  }
}

/** Helpers shared by the list boards: all lists, a single list and the kanban board */
export class ListBoards {
  /** "Favorites" quick filter: in the "All" view, only show pinned lists */
  static lists(ctx: ShixuViewContext): ListInfo[] {
    if (ctx.section !== "list" || ctx.quickFilter !== "favorites") return ctx.store.lists;
    return ctx.store.lists.filter((l) => ctx.store.isListPinned(l.name));
  }

  /** Show an empty state when there are no pinned lists under the "Favorites" filter; returns whether it was rendered */
  static renderNoPinned(ctx: ShixuViewContext, board: HTMLElement): boolean {
    if (ctx.section !== "list" || ctx.quickFilter !== "favorites" || ListBoards.lists(ctx).length) return false;
    board.classList.add("sx-single-col-board");
    renderEmpty(board.createDiv("sx-stream-wrap"), tr("view.noPinnedLists"), "pin");
    return true;
  }

  static isVisible(ctx: ShixuViewContext, t: TaskNode, listName?: string): boolean {
    if (!ctx.query && ctx.hideDone() && t.status !== " ") return false;
    if (!matchesQuickFilter(ctx, t)) return false;
    return matchesQuery(ctx, t, listName);
  }
}

