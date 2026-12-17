// Batch mode: selecting several tasks and completing, moving, rescheduling or deleting them together
import { Notice } from "obsidian";
import { addDays, fmtDate, parseDateOrToday, today } from "../../../parser/dates";
import { tr } from "../../../i18n";
import type { ShixuView } from "../../view";

export function buildBatchBar(view: ShixuView, el: HTMLElement) {
  const ids = [...view.batchIds];
  el.createSpan("sx-batch-count").setText(tr("view.selectedCount", { n: ids.length }));

  const acts = el.createDiv("sx-batch-acts");
  const run = async (fn: () => Promise<number>, msg: (n: number) => string) => {
    if (!ids.length) return;
    const n = await fn();
    view.batchIds.clear();
    view.batchMode = false;
    if (n > 0) new Notice(msg(n));
  };

  acts.createEl("button", { cls: "sx-btn-primary sx-btn-xs", text: tr("common.complete") }).addEventListener("click", () =>
    void run(() => view.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }))
  );
  acts.createEl("button", { cls: "sx-btn sx-btn-xs", text: tr("common.today") }).addEventListener("click", () =>
    void run(() => view.store.batchPostpone(ids, today()), (n) => tr("view.movedTasksToToday", { count: n }))
  );
  acts.createEl("button", { cls: "sx-btn sx-btn-xs", text: tr("common.tomorrow") }).addEventListener("click", () =>
    void run(() => view.store.batchPostpone(ids, fmtDate(addDays(parseDateOrToday(today()), 1))), (n) => tr("view.movedTasksToTomorrow", { count: n }))
  );

  const moveSel = acts.createEl("select", { cls: "sx-btn sx-btn-xs" });
  moveSel.createEl("option", { value: "", text: tr("view.moveTo") });
  for (const l of view.store.lists) moveSel.createEl("option", { value: l.name, text: l.name });
  moveSel.addEventListener("change", () => {
    if (!moveSel.value) return;
    const target = moveSel.value;
    void run(() => view.store.batchMove(ids, target), (n) => tr("view.movedTasksTo", { count: n, target }));
  });

  acts.createEl("button", { cls: "sx-btn sx-btn-xs sx-btn-danger", text: tr("common.delete") }).addEventListener("click", () =>
    void run(() => view.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }))
  );
}

export function syncBatchDom(view: ShixuView) {
  view.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]").forEach((el) => {
    const id = el.dataset.id || "";
    const on = view.batchIds.has(id);
    el.classList.toggle("is-selected", on);
    const cb = el.querySelector<HTMLInputElement>(".sx-batch-chk");
    if (cb) cb.checked = on;
  });
  const bar = view.contentEl.querySelector<HTMLElement>(".sx-batchbar");
  if (bar) {
    bar.empty();
    buildBatchBar(view, bar);
  }
}
