// Task group: the task rows of a column, with collapsible completed tasks
import { setIcon } from "obsidian";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import { TaskDragDrop } from "./dragDrop";
import { renderEmpty } from "../widgets";
import type { ShixuViewContext } from "../context.svelte";
import { TaskRow } from "./row";

export class TaskGroup {
  static render(ctx: ShixuViewContext, container: HTMLElement, rows: { list: ListInfo; task: TaskNode }[], colKey: string, allowInlineDropList?: string) {
    const openRows = rows.filter((r) => r.task.status === " ");
    const doneRows = rows.filter((r) => r.task.status !== " ");

    if (!openRows.length && !doneRows.length) {
      renderEmpty(container, tr("common.noTasks"));
      return;
    }

    for (const r of openRows) TaskRow.build(ctx, container, r.list, r.task, 0, allowInlineDropList);
    if (allowInlineDropList && openRows.length) TaskDragDrop.bindTaskDropEnd(ctx, container.createDiv("sx-task-drop-end"), allowInlineDropList);

    if (doneRows.length) {
      const expanded = !!ctx.query || ctx.expandedDoneCols.has(colKey);
      const sec = container.createDiv("sx-done-group");
      const head = sec.createDiv("sx-done-head");
      setIcon(head.createSpan("sx-done-chev"), expanded ? "chevron-down" : "chevron-right");
      head.createSpan().setText(tr("view.completedCount", { n: doneRows.length }));
      head.addEventListener("click", () => {
        if (ctx.expandedDoneCols.has(colKey)) ctx.expandedDoneCols.delete(colKey);
        else ctx.expandedDoneCols.add(colKey);
        ctx.render();
      });
      if (expanded) {
        const sortedDone = [...doneRows].sort((a, b) => (b.task.completedAt || b.task.due || "").localeCompare(a.task.completedAt || a.task.due || ""));
        const limit = ctx.donePageLimits.get(colKey) || 20;
        const slice = sortedDone.slice(0, limit);
        for (const r of slice) TaskRow.build(ctx, sec, r.list, r.task, 0);
        if (sortedDone.length > limit) {
          const remain = sortedDone.length - limit;
          const moreBtn = sec.createEl("button", { cls: "sx-load-more-btn", text: tr("view.loadMoreLeft", { remain }) });
          moreBtn.addEventListener("click", () => {
            ctx.donePageLimits.set(colKey, limit + 30);
            ctx.render();
          });
        }
      }
    }
  }
}
