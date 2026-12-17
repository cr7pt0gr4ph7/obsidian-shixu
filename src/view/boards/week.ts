// Week board ("My week"): clean single-column vertical layout of the week's days (instead of 7 mostly empty columns)
import { addDays, fmtDate, fmtMonthDay, parseDateOrToday, today, WEEKDAYS } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";
import { DayBoard } from "./day";
import { TaskDragDrop } from "../task/dragDrop";
import { colCount, addSectionAddButton } from "../widgets";
import { TaskRow } from "../task/row";
import { matchesQuery } from "../filters";

export class WeekBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "week:stream";

    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), ctx.planOffset);
    const monday = addDays(base, -((base.getDay() + 6) % 7));
    const hideDone = ctx.hideDone();

    for (let i = 0; i < 7; i++) {
      const dateObj = addDays(monday, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;

      const rows = DayBoard.rowsForDay(ctx, d, isToday).filter((r) => matchesQuery(ctx, r.task) && (!hideDone || r.task.status === " "));
      const sorted = DayBoard.sortRows(ctx, rows);
      const dayIds = DayBoard.orderIds(ctx, d, isToday);
      const openCount = sorted.filter((r) => r.task.status === " ").length;

      const card = wrap.createDiv("sx-day-card" + (isToday ? " is-today" : ""));
      TaskDragDrop.bindDateTarget(ctx, card, d, dayIds);

      const head = card.createDiv("sx-day-card-head");
      const md = fmtMonthDay(dateObj);
      head.createSpan("sx-day-card-title").setText(`${WEEKDAYS[dateObj.getDay()]} · ${md}${isToday ? tr("view.todaySuffix") : ""}`);
      colCount(head, openCount);
      addSectionAddButton(
        head,
        tr("common.newTaskOn", { d }),
        () => ctx.openContextAddModal({ dateStr: d }),
        DayBoard.resetOrder(ctx, d, isToday)
      );

      const body = card.createDiv("sx-day-card-body");
      if (!sorted.length) body.createDiv("sx-empty sx-empty-compact").setText(tr("common.noTasks"));
      else for (const r of sorted) TaskRow.build(ctx, body, r.list, r.task, 0, undefined, d, dayIds);
    }
  }
}
