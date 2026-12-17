// Batch mode: show the selection on the task rows that are still rendered imperatively
import type { ShixuViewContext } from "../context.svelte";

export class BatchBar {
  static syncDom(ctx: ShixuViewContext) {
    ctx.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]").forEach((el) => {
      const id = el.dataset.id || "";
      const on = ctx.batchIds.has(id);
      el.classList.toggle("is-selected", on);
      const cb = el.querySelector<HTMLInputElement>(".sx-batch-chk");
      if (cb) cb.checked = on;
    });
  }
}
