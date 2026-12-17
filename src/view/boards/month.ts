// Month board ("My month"): compact completion heatmap calendar on the left and a continuously scrolling feed of the days on the right
import { addDays, fmtDate, fmtMonthDay, pad, parseDateOrToday, today, WEEKDAYS } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { TaskDragDrop } from "../task/dragDrop";
import { colCount, addSectionAddButton } from "../widgets";
import { TaskRow } from "../task/row";
import { matchesQuery } from "../filters";

export class MonthBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.classList.add("sx-month-board");
    const y = ctx.monthCursor.getFullYear();
    const m = ctx.monthCursor.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const todayStr = today();

    // Ensure monthSelectedDate lies within the month being shown
    const monthPrefix = `${y}-${pad(m + 1)}-`;
    if (!ctx.monthSelectedDate.startsWith(monthPrefix)) {
      ctx.monthSelectedDate = todayStr.startsWith(monthPrefix) ? todayStr : `${monthPrefix}01`;
    }

    // Group the month's tasks by date (completion records go under completedAt first, incomplete tasks under due)
    const byDay = new Map<string, { list: ListInfo; task: TaskNode }[]>();
    const doneCountByDay = new Map<string, number>();
    const openCountByDay = new Map<string, number>();
    let monthDoneTotal = 0;
    let activeDays = 0;

    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        if (!matchesQuery(ctx, t)) continue;
        if (t.status === "x") {
          const bucketDate = t.completedAt || t.due;
          if (!bucketDate || !bucketDate.startsWith(monthPrefix)) continue;
          if (!byDay.has(bucketDate)) byDay.set(bucketDate, []);
          byDay.get(bucketDate)?.push({ list: l, task: t });
          doneCountByDay.set(bucketDate, (doneCountByDay.get(bucketDate) || 0) + 1);
          monthDoneTotal++;
        } else if (t.status === " " && t.startDate && t.due && t.startDate < t.due) {
          for (let dd = 1; dd <= daysInMonth; dd++) {
            const ds = `${y}-${pad(m + 1)}-${pad(dd)}`;
            if (ds >= t.startDate && ds <= t.due) {
              if (!byDay.has(ds)) byDay.set(ds, []);
              byDay.get(ds)?.push({ list: l, task: t });
              openCountByDay.set(ds, (openCountByDay.get(ds) || 0) + 1);
            }
          }
        } else {
          const bucketDate = t.due || t.startDate;
          if (!bucketDate || !bucketDate.startsWith(monthPrefix)) continue;
          if (!byDay.has(bucketDate)) byDay.set(bucketDate, []);
          byDay.get(bucketDate)?.push({ list: l, task: t });
          if (t.status === " ") {
            openCountByDay.set(bucketDate, (openCountByDay.get(bucketDate) || 0) + 1);
          }
        }
      }
    }
    for (const c of doneCountByDay.values()) if (c > 0) activeDays++;

    const split = board.createDiv("sx-month-split");

    // Left: compact green heatmap calendar panel (lunar calendar and solar terms not shown)
    const left = split.createDiv("sx-hm-panel");
    const summary = left.createDiv("sx-hm-summary");
    const sumLeft = summary.createDiv("sx-hm-sum-left");
    sumLeft.createDiv("sx-hm-stat").setText(tr("view.doneThisMonth", { monthDoneTotal }));
    sumLeft.createDiv("sx-hm-stat-sub").setText(tr("view.activeDays", { count: activeDays }));
    const mNav = summary.createDiv("sx-hm-mobile-nav");
    mNav.createEl("button", { cls: "sx-hm-mnav-btn", text: "‹" }).addEventListener("click", () => {
      ctx.monthCursor = new Date(y, m - 1, 1); ctx.monthSelectedDate = fmtDate(ctx.monthCursor); ctx.needScrollMonthToSelected = true; ctx.render();
    });
    mNav.createEl("button", { cls: "sx-hm-mnav-btn", text: tr("common.thisMonth") }).addEventListener("click", () => {
      const d = new Date(); ctx.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1); ctx.monthSelectedDate = today(); ctx.needScrollMonthToSelected = true; ctx.render();
    });
    mNav.createEl("button", { cls: "sx-hm-mnav-btn", text: "›" }).addEventListener("click", () => {
      ctx.monthCursor = new Date(y, m + 1, 1); ctx.monthSelectedDate = fmtDate(ctx.monthCursor); ctx.needScrollMonthToSelected = true; ctx.render();
    });

    const calGrid = left.createDiv("sx-hm-grid");
    for (const w of tr("date.weekdaysMin", { returnObjects: true })) {
      calGrid.createDiv("sx-hm-wd").setText(w);
    }
    for (let i = 0; i < offset; i++) calGrid.createDiv("sx-hm-cell is-blank");

    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${y}-${pad(m + 1)}-${pad(d)}`;
      const doneN = doneCountByDay.get(ds) || 0;
      const openN = openCountByDay.get(ds) || 0;
      const level = doneN === 0 ? 0 : doneN === 1 ? 1 : doneN === 2 ? 2 : doneN <= 4 ? 3 : 4;

      const cell = calGrid.createDiv(
        `sx-hm-cell hm-${level}` +
          (ds === todayStr ? " is-today" : "") +
          (ds === ctx.monthSelectedDate ? " is-selected" : "")
      );
      cell.title = tr("view.heatmapTooltip", { ds, doneN, openN });
      TaskDragDrop.bindDateTarget(ctx, cell, ds);

      cell.createSpan("sx-hm-num").setText(String(d));
      if (openN > 0) cell.createSpan("sx-hm-open-dot");

      cell.addEventListener("click", () => {
        ctx.monthSelectedDate = ds;
        ctx.needScrollMonthToSelected = true;
        ctx.render();
      });
    }

    // Heatmap legend
    const legend = left.createDiv("sx-hm-legend");
    legend.createSpan().setText(tr("view.heatmapLess"));
    for (let lv = 0; lv <= 4; lv++) legend.createSpan(`sx-hm-leg-box hm-${lv}`);
    legend.createSpan().setText(tr("view.heatmapMore"));

    // Right: continuously scrolling detail feed for the whole month (selected day centered, previous day above, next day below)
    const right = split.createDiv("sx-month-stream");
    right.dataset.scrollKey = `month-stream:${y}-${m}`;

    const selDateObj = parseDateOrToday(ctx.monthSelectedDate);
    const prevDs = fmtDate(addDays(selDateObj, -1));
    const nextDs = fmtDate(addDays(selDateObj, 1));

    // Render the whole month by day: all dates this month with tasks + the selected day and the two days around it, keeping the context above and below continuous
    const renderDates: string[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${y}-${pad(m + 1)}-${pad(d)}`;
      if (byDay.has(ds) || ds === ctx.monthSelectedDate || ds === prevDs || ds === nextDs) {
        renderDates.push(ds);
      }
    }

    for (const ds of renderDates) {
      const dObj = parseDateOrToday(ds);
      const rawRows = byDay.get(ds) || [];
      const rows = ctx.sortRows(ctx.monthOnlyDone ? rawRows.filter((r) => r.task.status === "x") : rawRows);
      const doneN = rows.filter((r) => r.task.status === "x").length;
      const openN = rows.filter((r) => r.task.status === " ").length;
      const isSelected = ds === ctx.monthSelectedDate;

      const card = right.createDiv("sx-month-day-card" + (isSelected ? " is-active-day" : "") + (ds === todayStr ? " is-today" : ""));
      card.dataset.date = ds;
      TaskDragDrop.bindDateTarget(ctx, card, ds);

      const head = card.createDiv("sx-day-card-head");
      head.createSpan("sx-day-card-title").setText(`${fmtMonthDay(dObj)} ${WEEKDAYS[dObj.getDay()]}${ds === todayStr ? tr("common.todaySuffix") : ""}`);
      const badgeText =
        doneN > 0
          ? tr("view.badgeDone", { doneN }) + (openN > 0 ? tr("view.badgeOpenSuffix", { openN }) : "")
          : openN > 0
            ? tr("view.badgeOpen", { openN })
            : tr("view.free");
      colCount(head, rows.length, badgeText);
      addSectionAddButton(head, tr("view.newTaskOn", { ds }), () =>
        ctx.openContextAddModal({ dateStr: ds })
      );

      const body = card.createDiv("sx-day-card-body");
      if (!rows.length) {
        body.createDiv("sx-empty sx-empty-compact").setText(tr("view.noTasksOnThisDay"));
      } else {
        for (const r of rows) TaskRow.build(ctx, body, r.list, r.task, 0, undefined, ds);
      }
    }
  }
}
