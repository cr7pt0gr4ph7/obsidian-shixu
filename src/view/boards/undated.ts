// Unscheduled board (inbox): tasks without a date, grouped by list
import { setIcon } from "obsidian";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";
import { colCount, renderEmpty } from "../widgets";
import { TaskGroup } from "../task/group";
import { RailLists } from "../rail/lists";
import { matchesQuery } from "../filters";

export class UndatedBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const hideDone = !ctx.query && ctx.hideDone();
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "undated:main";

    let totalShown = 0;
    for (const l of ctx.store.lists) {
      const rows = ctx.sortRows(
        l.tasks
          .filter((t) => !t.due && (!hideDone || t.status === " ") && matchesQuery(ctx, t, l.name))
          .map((task) => ({ list: l, task }))
      );
      if (!rows.length) continue;
      totalShown += rows.length;

      const sec = wrap.createDiv("sx-list-section");
      const head = sec.createDiv("sx-list-sec-head");
      const ic = head.createSpan("sx-list-ic c-" + ctx.store.colorOf(l.name));
      setIcon(ic, ctx.store.iconOf(l.name));
      head.createSpan("sx-col-name").setText(l.name);
      colCount(head, rows.filter((r) => r.task.status === " ").length);
      head.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        RailLists.openMenu(ctx, ev, l);
      });

      const body = sec.createDiv("sx-list-sec-body");
      TaskGroup.render(ctx, body, rows, `undated:${l.name}`, l.name);
    }
    if (!totalShown) renderEmpty(wrap, tr("view.noUnscheduledTasks"));
  }
}
