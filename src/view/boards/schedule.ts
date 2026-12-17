// Schedule board: hourly timeline (07:00–23:00) of timed tasks, with drop targets for each hour
import { Notice } from "obsidian";
import { addDays, fmtDate, pad, parseDateOrToday, today, WEEKDAYS } from "../../parser/dates";
import { tr } from "../../i18n";
import { AddTaskModal } from "../modals/addTask";
import { ListInfo, taskCoversDate, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { TaskDragDrop } from "../task/dragDrop";
import { colCount } from "../widgets";
import { TaskRow } from "../task/row";
import { matchesQuery } from "../filters";

export class ScheduleBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-timeline-wrap");
    wrap.dataset.scrollKey = "schedule:timeline";

    const todayStr = today();
    const dateObj = addDays(parseDateOrToday(todayStr), ctx.scheduleOffset);
    const dStr = fmtDate(dateObj);
    const isToday = dStr === todayStr;
    const hideDone = ctx.hideDone();

    const dayHead = wrap.createDiv("sx-timeline-datebar");
    dayHead.createSpan("sx-timeline-date").setText(`${dStr} ${WEEKDAYS[dateObj.getDay()]}${isToday ? tr("common.todaySuffix") : ""}`);

    const allDayRows: { list: ListInfo; task: TaskNode }[] = [];
    const byHour = new Map<number, { list: ListInfo; task: TaskNode }[]>();

    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        if (hideDone && t.status !== " ") continue;
        if (!matchesQuery(ctx, t)) continue;
        const matchDay = taskCoversDate(t, dStr) || (isToday && t.due && t.due < dStr && t.status === " ");
        if (!matchDay) continue;
        if (t.time) {
          const h = Math.max(7, Math.min(23, Number(t.time.split(":")[0]) || 9));
          if (!byHour.has(h)) byHour.set(h, []);
          byHour.get(h)?.push({ list: l, task: t });
        } else {
          allDayRows.push({ list: l, task: t });
        }
      }
    }

    // All-day / no specific time area (can be dragged to an hour slot below to set the time automatically)
    const allDayCard = wrap.createDiv("sx-timeline-allday");
    const adHead = allDayCard.createDiv("sx-timeline-allday-head");
    adHead.createSpan().setText(tr("view.allDayNoTime"));
    colCount(adHead, allDayRows.length);
    if (allDayRows.length) {
      const adBody = allDayCard.createDiv("sx-timeline-allday-body");
      for (const r of ctx.sortRows(allDayRows)) TaskRow.build(ctx, adBody, r.list, r.task, 0, undefined, dStr);
    }

    // 07:00 - 23:00 hourly timeline
    const grid = wrap.createDiv("sx-timeline-grid");
    const nowHour = new Date().getHours();
    const nowMin = new Date().getMinutes();

    for (let h = 7; h <= 23; h++) {
      const hourStr = `${pad(h)}:00`;
      const row = grid.createDiv("sx-tl-row" + (isToday && h === nowHour ? " is-now-hour" : ""));
      row.createDiv("sx-tl-label").setText(hourStr);

      const slot = row.createDiv("sx-tl-slot");
      if (isToday && h === nowHour) {
        const line = slot.createDiv("sx-tl-nowline");
        line.style.top = `${Math.round((nowMin / 60) * 100)}%`;
      }

      // Drag a task onto this hour slot → automatically set to this date + HH:00
      slot.addEventListener("dragover", (ev) => {
        if (ev.dataTransfer?.types.includes("text/shixu-task")) {
          ev.preventDefault();
          slot.classList.add("is-drag-over");
        }
      });
      slot.addEventListener("dragleave", () => slot.classList.remove("is-drag-over"));
      slot.addEventListener("drop", (ev) => {
      void (async () => {
        slot.classList.remove("is-drag-over");
        const taskId = ev.dataTransfer?.getData("text/shixu-task");
        if (taskId) {
          ev.preventDefault();
          await ctx.store.update(taskId, { due: dStr, time: hourStr });
          new Notice(tr("view.scheduledFor", { hourStr }));
        }

      })();
    });

      // Click an empty slot to create an event at that time directly
      slot.addEventListener("click", (ev) => {
        if (ev.target !== slot) return;
        new AddTaskModal(ctx.app, ctx.store, {
          dateStr: dStr,
          timeStr: hourStr,
          defaultList: ctx.lastAddList,
          onDone: (ln) => (ctx.lastAddList = ln),
        }).open();
      });

      const items = (byHour.get(h) || []).sort((a, b) => (a.task.time || "").localeCompare(b.task.time || ""));
      for (const r of items) {
        const block = slot.createDiv(
          "sx-tl-event c-" + ctx.store.colorOf(r.list.name) + (r.task.status !== " " ? " is-done" : "")
        );
        TaskDragDrop.bindTask(ctx, block, r.task.id);
        const chk = block.createEl("button", { cls: "sx-circle c-" + ctx.store.colorOf(r.list.name) });
        chk.setText(r.task.status === "x" ? "✓" : r.task.status === "-" ? "✕" : "");
        chk.addEventListener("click", (ev) => {
          ev.stopPropagation();
          void ctx.store.toggle(r.task.id);
        });
        block.createSpan("sx-tl-time").setText(r.task.time || hourStr);
        block.createSpan("sx-tl-title").setText(r.task.title);
        block.addEventListener("click", (ev) => {
          ev.stopPropagation();
          ctx.selectedId = r.task.id;
          ctx.render();
        });
      }
    }
  }
}
