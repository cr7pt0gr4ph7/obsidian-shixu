// Matrix board: tasks in the four important/urgent quadrants (a single quadrant can be enlarged to full screen), and its date filter
import { Notice, setIcon } from "obsidian";
import { addDays, fmtDate, overdueDays, parseDateOrToday, today } from "../../parser/dates";
import { tr } from "../../i18n";
import { ListInfo, taskCoversDate, TaskNode } from "../../store";
import { matchesQuery } from "../filters";
import type { ShixuViewContext } from "../context.svelte";
import { colCount, renderEmpty, addSectionAddButton } from "../widgets";
import { TaskRow } from "../task/row";

/** Date filter of the matrix board */
export function quadDateMatches(ctx: ShixuViewContext, t: TaskNode): boolean {
  if (ctx.quadDateFilter === "all") return true;
  const now = today();
  const nowObj = parseDateOrToday(now);
  switch (ctx.quadDateFilter) {
    case "today":
      return taskCoversDate(t, now) || !!(t.due && t.due < now && t.status === " ");
    case "week": {
      const mon = fmtDate(addDays(nowObj, -((nowObj.getDay() + 6) % 7)));
      const sun = fmtDate(addDays(parseDateOrToday(mon), 6));
      const s = t.startDate || t.due;
      const e = t.due || t.startDate;
      return !!(s && e && ((s <= sun && e >= mon) || (e < mon && t.status === " ")));
    }
    case "month": {
      const prefix = now.slice(0, 7);
      const mStart = `${prefix}-01`;
      const mEnd = `${prefix}-31`;
      const s = t.startDate || t.due;
      const e = t.due || t.startDate;
      return !!(s && e && s <= mEnd && e >= mStart);
    }
    case "overdue":
      return t.status === " " && (t.postponed > 0 || overdueDays(t.due, now) > 0);
    case "dated":
      return !!(t.due || t.startDate);
    case "undated":
      return !t.due && !t.startDate;
    case "custom":
      return !!ctx.quadCustomDate && taskCoversDate(t, ctx.quadCustomDate);
    default:
      return true;
  }
}

export class QuadrantBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    const hideDone = !ctx.query && ctx.hideDone();
    const quads: { title: string; idx: string; cls: string; test: (t: TaskNode) => boolean; imp: boolean; urg: boolean }[] = [
      { title: tr("common.importantUrgent"), idx: "Ⅰ", cls: "q1", imp: true, urg: true, test: (t) => t.important && t.urgent },
      { title: tr("view.importantNotUrgent"), idx: "Ⅱ", cls: "q2", imp: true, urg: false, test: (t) => t.important && !t.urgent },
      { title: tr("view.urgentNotImportant"), idx: "Ⅲ", cls: "q3", imp: false, urg: true, test: (t) => !t.important && t.urgent },
      { title: tr("view.neitherImportantNorUrgent"), idx: "Ⅳ", cls: "q4", imp: false, urg: false, test: (t) => !t.important && !t.urgent },
    ];
    const grid = board.createDiv("sx-quad-grid" + (ctx.expandedQuad ? " is-zoomed" : ""));
    for (const q of quads) {
      if (ctx.expandedQuad && ctx.expandedQuad !== q.cls) continue;
      const card = grid.createDiv("sx-quad-card " + q.cls);
      card.addEventListener("dragover", (ev) => {
        if (ev.dataTransfer?.types.includes("text/shixu-task")) {
          ev.preventDefault();
          card.classList.add("is-drag-over");
        }
      });
      card.addEventListener("dragleave", (ev) => {
        if (!card.contains(ev.relatedTarget as Node)) card.classList.remove("is-drag-over");
      });
      card.addEventListener("drop", (ev) => {
      void (async () => {
        card.classList.remove("is-drag-over");
        const taskId = ev.dataTransfer?.getData("text/shixu-task");
        if (taskId) {
          ev.preventDefault();
          await ctx.store.update(taskId, { important: q.imp, urgent: q.urg });
          new Notice(tr("view.movedToQuadrant", { title: q.title }));
        }

      })();
    });

      const head = card.createDiv("sx-quad-head");
      head.createSpan("sx-quad-idx").setText(q.idx);
      head.createSpan("sx-quad-title").setText(q.title);

      const rows: { list: ListInfo; task: TaskNode }[] = [];
      for (const l of ctx.store.lists) {
        if (ctx.quadListFilter && l.name !== ctx.quadListFilter) continue;
        for (const t of l.tasks) {
          if ((!hideDone || t.status === " ") && q.test(t) && quadDateMatches(ctx, t) && matchesQuery(ctx, t)) {
            rows.push({ list: l, task: t });
          }
        }
      }
      const sorted = ctx.sortRows(rows);
      colCount(head, sorted.filter((r) => r.task.status === " ").length);

      const addDefaultDate = ctx.quadDateFilter === "today" ? today() : ctx.quadDateFilter === "custom" ? ctx.quadCustomDate : undefined;
      addSectionAddButton(head, tr("view.newTaskInQuadrant", { title: q.title }), () =>
        ctx.openContextAddModal({
          dateStr: addDefaultDate,
          important: q.imp,
          urgent: q.urg,
          defaultList: ctx.quadListFilter || null,
        })
      );

      const zoomBtn = head.createEl("button", { cls: "sx-icon-btn sx-quad-zoom", title: ctx.expandedQuad ? tr("view.backTo2x2") : tr("view.focusThisQuadrant") });
      setIcon(zoomBtn, ctx.expandedQuad ? "minimize-2" : "maximize-2");
      zoomBtn.addEventListener("click", () => {
        ctx.expandedQuad = ctx.expandedQuad === q.cls ? null : q.cls;
        ctx.render();
      });

      const body = card.createDiv("sx-quad-body");
      body.dataset.scrollKey = `quad:${q.cls}`;
      if (!sorted.length) renderEmpty(body, tr("common.noTasks"));
      else for (const r of sorted) TaskRow.build(ctx, body, r.list, r.task, 0);
    }
  }
}
