// Day board ("My day"): stacked focus feed of one or more upcoming days, with the day's progress and manual task order
import { setIcon } from "obsidian";
import { addDays, diffDays, fmtDate, fmtMonthDay, parseDateOrToday, today, WEEKDAYS } from "../../parser/dates";
import { tr } from "../../i18n";
import { ListInfo, sortByDayOrder, taskCoversDate, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { TaskDragDrop } from "../task/dragDrop";
import { colCount, addSectionAddButton } from "../widgets";
import { TaskRow } from "../task/row";
import { matchesQuery } from "../filters";

export class DayBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "day:stack";

    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), ctx.planOffset);
    const span = ctx.daySpan();
    const hideDone = ctx.hideDone();

    for (let i = 0; i < span; i++) {
      const dateObj = addDays(base, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;

      const allForDay = DayBoard.rowsForDay(ctx, d, isToday).filter((r) => matchesQuery(ctx, r.task));
      const dayIds = DayBoard.orderIds(ctx, d, isToday);

      const openCount = allForDay.filter((r) => r.task.status === " ").length;
      const doneCount = allForDay.filter((r) => r.task.status === "x").length;
      const totalCount = allForDay.length;
      const visibleRows = DayBoard.sortRows(ctx, allForDay.filter((r) => !hideDone || r.task.status === " "));

      const card = wrap.createDiv("sx-day-card" + (isToday ? " is-today" : "") + (i === 0 ? " is-primary-day" : ""));
      TaskDragDrop.bindDateTarget(ctx, card, d, dayIds);

      const collapsed = i > 0 && ctx.collapsedGroups.has(`day:${d}`);
      const head = card.createDiv("sx-day-card-head");
      if (i > 0) {
        const chev = head.createSpan("sx-agenda-chev");
        setIcon(chev, collapsed ? "chevron-right" : "chevron-down");
        head.addClass("is-clickable");
        head.addEventListener("click", () => {
          if (ctx.collapsedGroups.has(`day:${d}`)) ctx.collapsedGroups.delete(`day:${d}`);
          else ctx.collapsedGroups.add(`day:${d}`);
          ctx.render();
        });
      }

      const md = fmtMonthDay(dateObj);
      const rel =
        d === todayStr
          ? tr("common.today")
          : diffDays(todayStr, d) === 1
            ? tr("common.tomorrow")
            : diffDays(todayStr, d) === 2
              ? tr("common.in2Days")
              : "";
      const dayDate = `${md} ${WEEKDAYS[dateObj.getDay()]}`;
      const dayTitle = rel ? `${rel} · ${dayDate}` : `${dayDate}`;
      head.createSpan("sx-day-card-title").setText(dayTitle);
      colCount(head, openCount);
      addSectionAddButton(
        head,
        tr("common.newTaskOn", { d }),
        () => ctx.openContextAddModal({ dateStr: d }),
        DayBoard.resetOrder(ctx, d, isToday)
      );

      if (i === 0 && totalCount > 0) {
        const pct = Math.round((doneCount / totalCount) * 100);
        const prog = card.createDiv("sx-day-progress");
        const bar = prog.createDiv("sx-day-progress-bar");
        bar.createDiv("sx-day-progress-fill").style.width = `${pct}%`;
        prog.createSpan("sx-day-progress-text").setText(`${doneCount}/${totalCount} (${pct}%)`);

        const doneRows = ctx.sortRows(allForDay.filter((r) => r.task.status === "x" || r.task.status === "-"));
        const doneList = card.createDiv("sx-day-done-list");
        if (!doneRows.length) doneList.createDiv("sx-day-done-empty").setText(tr("common.noCompletedTasks"));
        for (const r of doneRows) {
          const failed = r.task.status === "-";
          const item = doneList.createDiv("sx-day-done-item" + (failed ? " is-fail" : ""));
          setIcon(item.createSpan("sx-day-done-ic"), failed ? "x" : "check");
          item.createSpan("sx-day-done-title").setText(r.task.title);
          item.createSpan("sx-day-done-list-name").setText(r.list.name);
          if (r.task.id === ctx.selectedId) item.addClass("is-selected");
          item.addEventListener("click", (ev) => {
            ev.stopPropagation();
            ctx.selectedId = r.task.id;
            ctx.render();
          });
        }

        prog.addClass("is-clickable");
        prog.setAttr("role", "button");
        prog.setAttr("tabindex", "0");
        prog.setAttr("title", `${dayTitle} · ${tr("common.tasksCompleted", { done: doneCount, count: totalCount, pct })}`);
        const applyExpanded = () => {
          prog.toggleClass("is-expanded", ctx.dayProgressExpanded);
          prog.setAttr("aria-expanded", String(ctx.dayProgressExpanded));
          doneList.toggleClass("is-hidden", !ctx.dayProgressExpanded);
        };
        applyExpanded();
        const toggle = () => {
          ctx.dayProgressExpanded = !ctx.dayProgressExpanded;
          applyExpanded();
        };
        prog.addEventListener("click", toggle);
        prog.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            toggle();
          }
        });
      }

      if (!collapsed) {
        const body = card.createDiv("sx-day-card-body");
        if (!visibleRows.length) body.createDiv("sx-empty sx-empty-compact").setText(tr("common.noTasks"));
        else for (const r of visibleRows) TaskRow.build(ctx, body, r.list, r.task, 0, undefined, d, dayIds);
      }
    }
  }

  /** All top-level tasks covering a given day (today additionally includes overdue incomplete tasks), unaffected by search and "hide completed" */
  static rowsForDay(ctx: ShixuViewContext, d: string, isToday: boolean): { list: ListInfo; task: TaskNode }[] {
    const rows: { list: ListInfo; task: TaskNode }[] = [];
    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        if (taskCoversDate(t, d)) rows.push({ list: l, task: t });
        else if (isToday && t.due && t.due < d && t.status === " ") rows.push({ list: l, task: t });
      }
    }
    return rows;
  }

  /** Day view sort: by the `[order::n]` field in manual sort mode, otherwise by the current sort mode */
  static sortRows<T extends { task: TaskNode }>(ctx: ShixuViewContext, rows: T[]): T[] {
    return ctx.sortMode() === "manual" ? sortByDayOrder(rows) : ctx.sortRows(rows);
  }

  /** Drag-sortable incomplete tasks of a day, in the current display order (renumbered accordingly after dragging) */
  static orderIds(ctx: ShixuViewContext, d: string, isToday: boolean): string[] {
    return DayBoard.sortRows(ctx, DayBoard.rowsForDay(ctx, d, isToday).filter((r) => r.task.status === " ")).map((r) => r.task.id);
  }

  /** Reset-order options for the header of the day card of `d` */
  static resetOrder(ctx: ShixuViewContext, d: string, isToday: boolean): { enabled: boolean; onReset: () => void } {
    const ids = DayBoard.rowsForDay(ctx, d, isToday)
      .filter((r) => r.task.order !== null && r.task.order !== undefined)
      .map((r) => r.task.id);
    return { enabled: ids.length > 0, onReset: () => void ctx.store.clearOrder(ids) };
  }
}

