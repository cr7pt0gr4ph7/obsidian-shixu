// Batch mode: selecting several tasks and completing, moving, rescheduling or deleting them together
import { Notice } from "obsidian";
import { addDays, fmtDate, parseDateOrToday, today } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";

export class BatchBar {
  static build(ctx: ShixuViewContext, el: HTMLElement) {
    const ids = [...ctx.batchIds];
    el.createSpan("sx-batch-count").setText(tr("view.selectedCount", { n: ids.length }));

    const acts = el.createDiv("sx-batch-acts");
    const run = async (fn: () => Promise<number>, msg: (n: number) => string) => {
      if (!ids.length) return;
      const n = await fn();
      ctx.batchIds.clear();
      ctx.batchMode = false;
      if (n > 0) new Notice(msg(n));
    };

    acts.createEl("button", { cls: "sx-btn-primary sx-btn-xs", text: tr("common.complete") }).addEventListener("click", () =>
      void run(() => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }))
    );
    acts.createEl("button", { cls: "sx-btn sx-btn-xs", text: tr("common.today") }).addEventListener("click", () =>
      void run(() => ctx.store.batchPostpone(ids, today()), (n) => tr("view.movedTasksToToday", { count: n }))
    );
    acts.createEl("button", { cls: "sx-btn sx-btn-xs", text: tr("common.tomorrow") }).addEventListener("click", () =>
      void run(() => ctx.store.batchPostpone(ids, fmtDate(addDays(parseDateOrToday(today()), 1))), (n) => tr("view.movedTasksToTomorrow", { count: n }))
    );

    const moveSel = acts.createEl("select", { cls: "sx-btn sx-btn-xs" });
    moveSel.createEl("option", { value: "", text: tr("view.moveTo") });
    for (const l of ctx.store.lists) moveSel.createEl("option", { value: l.name, text: l.name });
    moveSel.addEventListener("change", () => {
      if (!moveSel.value) return;
      const target = moveSel.value;
      void run(() => ctx.store.batchMove(ids, target), (n) => tr("view.movedTasksTo", { count: n, target }));
    });

    acts.createEl("button", { cls: "sx-btn sx-btn-xs sx-btn-danger", text: tr("common.delete") }).addEventListener("click", () =>
      void run(() => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }))
    );
  }

  static syncDom(ctx: ShixuViewContext) {
    ctx.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]").forEach((el) => {
      const id = el.dataset.id || "";
      const on = ctx.batchIds.has(id);
      el.classList.toggle("is-selected", on);
      const cb = el.querySelector<HTMLInputElement>(".sx-batch-chk");
      if (cb) cb.checked = on;
    });
    const bar = ctx.contentEl.querySelector<HTMLElement>(".sx-batchbar");
    if (bar) {
      bar.empty();
      BatchBar.build(ctx, bar);
    }
  }
}

