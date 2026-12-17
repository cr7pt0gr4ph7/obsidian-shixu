// List boards ("All" and single lists): focused list mode (default) or multi-column kanban mode
import { setIcon } from "obsidian";
import { tr } from "../../../i18n";
import { ListAppearanceModal } from "../../modals/appearance";
import type { ListInfo, TaskNode } from "../../../store";
import type { ShixuView } from "../../view";
import { bindColumnDrag, bindListDropTarget } from "../task/dragDrop";
import { colCount, renderEmpty, addSectionAddButton } from "../widgets";
import { renderTaskGroup } from "../task/group";
import { openListMenu, promptNewList } from "../rail/lists";
import { matchesQuery, matchesQuickFilter } from "../filters";

export function renderFocusedAllList(view: ShixuView, board: HTMLElement) {
  if (renderNoPinnedLists(view, board)) return;
  board.classList.add("sx-single-col-board");
  const wrap = board.createDiv("sx-stream-wrap");
  wrap.dataset.scrollKey = "all:list";

  for (const l of boardLists(view)) {
    const ordered = view.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => visibleInBoard(view, r.task, l.name));
    const openCount = ordered.filter((r) => r.task.status === " ").length;
    if ((view.query || view.activeTag || (view.quickFilter !== "all" && view.quickFilter !== "favorites")) && !ordered.length) continue;

    const sec = wrap.createDiv("sx-list-section");
    sec.dataset.list = l.name;
    bindListDropTarget(view, sec, l.name);

    const collapsed = view.collapsedGroups.has(`all:${l.name}`);
    const head = sec.createDiv("sx-list-sec-head");
    const chev = head.createSpan("sx-agenda-chev");
    setIcon(chev, collapsed ? "chevron-right" : "chevron-down");

    const ic = head.createSpan("sx-list-ic c-" + view.store.colorOf(l.name));
    setIcon(ic, view.store.iconOf(l.name));
    ic.addEventListener("click", (ev) => {
      ev.stopPropagation();
      new ListAppearanceModal(view.app, view.store, l.name).open();
    });

    head.createSpan("sx-col-name").setText(l.name);
    colCount(head, openCount);

    addSectionAddButton(head, tr("common.newTaskIn", { name: l.name }), () =>
      view.openContextAddModal({ defaultList: l.name })
    );

    const more = head.createSpan("sx-col-more");
    setIcon(more, "ellipsis");
    more.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openListMenu(view, ev, l);
    });

    head.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openListMenu(view, ev, l);
    });

    head.addEventListener("click", () => {
      if (view.collapsedGroups.has(`all:${l.name}`)) view.collapsedGroups.delete(`all:${l.name}`);
      else view.collapsedGroups.add(`all:${l.name}`);
      view.render();
    });

    if (!collapsed) {
      const body = sec.createDiv("sx-list-sec-body");
      renderTaskGroup(view, body, ordered, `all:${l.name}`, l.name);
    }
  }
}

export function renderSingleList(view: ShixuView, board: HTMLElement) {
  board.classList.add("sx-single-col-board");
  const l = (view.activeListName && view.store.list(view.activeListName)) || view.store.lists[0];
  if (!l) return;
  view.activeListName = l.name;

  const wrap = board.createDiv("sx-stream-wrap");
  wrap.dataset.scrollKey = `single:${l.name}`;

  const card = wrap.createDiv("sx-list-section");
  card.dataset.list = l.name;

  const ordered = view.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => visibleInBoard(view, r.task, l.name));
  const body = card.createDiv("sx-list-sec-body");
  renderTaskGroup(view, body, ordered, `single:${l.name}`, l.name);
}

export function renderKanbanBoard(view: ShixuView, board: HTMLElement) {
  if (renderNoPinnedLists(view, board)) return;
  // Summary column
  const allItems: { list: ListInfo; task: TaskNode }[] = [];
  const lists = boardLists(view);
  for (const l of lists) {
    for (const t of l.tasks) {
      if (visibleInBoard(view, t)) allItems.push({ list: l, task: t });
    }
  }
  const sortedAll = view.sortRows(allItems);
  const allCol = board.createDiv("sx-col sx-col-all");
  const allHead = allCol.createDiv("sx-col-head");
  setIcon(allHead.createSpan("sx-col-head-ic"), "layers");
  allHead.createSpan("sx-col-name").setText(tr("common.all"));
  colCount(allHead, sortedAll.filter((it) => it.task.status === " ").length);
  const allBody = allCol.createDiv("sx-col-body");
  allBody.dataset.scrollKey = "col:__all__";
  renderTaskGroup(view, allBody, sortedAll, "col:__all__");

  for (const l of lists) {
    const col = board.createDiv("sx-col");
    col.dataset.list = l.name;
    bindListDropTarget(view, col, l.name);

    const head = col.createDiv("sx-col-head");
    head.draggable = true;
    bindColumnDrag(view, head, col, l.name);

    const iconBadge = head.createSpan("sx-list-ic c-" + view.store.colorOf(l.name));
    setIcon(iconBadge, view.store.iconOf(l.name));
    iconBadge.addEventListener("click", (ev) => {
      ev.stopPropagation();
      new ListAppearanceModal(view.app, view.store, l.name).open();
    });

    head.createSpan("sx-col-name").setText(l.name);
    const ordered = view.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => visibleInBoard(view, r.task));
    colCount(head, ordered.filter((r) => r.task.status === " ").length);

    addSectionAddButton(head, tr("common.newTaskIn", { name: l.name }), () =>
      view.openContextAddModal({ defaultList: l.name })
    );

    const more = head.createSpan("sx-col-more");
    setIcon(more, "ellipsis");
    more.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openListMenu(view, ev, l);
    });

    const listEl = col.createDiv("sx-col-body");
    listEl.dataset.scrollKey = `col:${l.name}`;
    renderTaskGroup(view, listEl, ordered, `col:${l.name}`, l.name);
  }

  const addCol = board.createDiv("sx-col sx-col-add");
  setIcon(addCol.createSpan("sx-add-ic"), "plus");
  addCol.createSpan().setText(tr("common.newList"));
  addCol.addEventListener("click", () => promptNewList(view));
}

/** "Favorites" quick filter: in the "All" view, only show pinned lists */
export function boardLists(view: ShixuView): ListInfo[] {
  if (view.section !== "list" || view.quickFilter !== "favorites") return view.store.lists;
  return view.store.lists.filter((l) => view.store.isListPinned(l.name));
}

/** Show an empty state when there are no pinned lists under the "Favorites" filter; returns whether it was rendered */
export function renderNoPinnedLists(view: ShixuView, board: HTMLElement): boolean {
  if (view.section !== "list" || view.quickFilter !== "favorites" || boardLists(view).length) return false;
  board.classList.add("sx-single-col-board");
  renderEmpty(board.createDiv("sx-stream-wrap"), tr("view.noPinnedLists"), "pin");
  return true;
}

export function visibleInBoard(view: ShixuView, t: TaskNode, listName?: string): boolean {
  if (!view.query && view.hideDone() && t.status !== " ") return false;
  if (!matchesQuickFilter(view, t)) return false;
  return matchesQuery(view, t, listName);
}
