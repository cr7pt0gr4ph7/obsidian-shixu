// Unscheduled board (inbox): tasks without a date, grouped by list
import { setIcon } from "obsidian";
import { tr } from "../../../i18n";
import type { ShixuView } from "../../view";
import { colCount, renderEmpty } from "../widgets";
import { renderTaskGroup } from "../task/group";
import { openListMenu } from "../rail/lists";
import { matchesQuery } from "../filters";

export function renderUndatedInbox(view: ShixuView, board: HTMLElement) {
  board.classList.add("sx-single-col-board");
  const hideDone = !view.query && view.hideDone();
  const wrap = board.createDiv("sx-stream-wrap");
  wrap.dataset.scrollKey = "undated:main";

  let totalShown = 0;
  for (const l of view.store.lists) {
    const rows = view.sortRows(
      l.tasks
        .filter((t) => !t.due && (!hideDone || t.status === " ") && matchesQuery(view, t, l.name))
        .map((task) => ({ list: l, task }))
    );
    if (!rows.length) continue;
    totalShown += rows.length;

    const sec = wrap.createDiv("sx-list-section");
    const head = sec.createDiv("sx-list-sec-head");
    const ic = head.createSpan("sx-list-ic c-" + view.store.colorOf(l.name));
    setIcon(ic, view.store.iconOf(l.name));
    head.createSpan("sx-col-name").setText(l.name);
    colCount(head, rows.filter((r) => r.task.status === " ").length);
    head.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openListMenu(view, ev, l);
    });

    const body = sec.createDiv("sx-list-sec-body");
    renderTaskGroup(view, body, rows, `undated:${l.name}`, l.name);
  }
  if (!totalShown) renderEmpty(wrap, tr("view.noUnscheduledTasks"));
}
