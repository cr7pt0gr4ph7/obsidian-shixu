// Recurring board: repeating tasks grouped by repeat rule
import { setIcon } from "obsidian";
import { canonicalRepeat, humanRepeat, today } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { colCount, addSectionAddButton } from "../widgets";
import { TaskGroup } from "../task/group";
import { matchesQuery } from "../filters";

export class RepeatBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    const hideDone = ctx.hideDone();
    // key is the standard repeat rule (custom rules go under "custom"), label is the display name
    const buckets: { key: string; label: string; icon: string; items: { list: ListInfo; task: TaskNode }[] }[] = [
      { key: "every day", label: humanRepeat("every day"), icon: "sun", items: [] },
      { key: "every weekday", label: humanRepeat("every weekday"), icon: "briefcase", items: [] },
      { key: "every week", label: humanRepeat("every week"), icon: "calendar-days", items: [] },
      { key: "every month", label: humanRepeat("every month"), icon: "calendar", items: [] },
      { key: "every year", label: humanRepeat("every year"), icon: "sparkles", items: [] },
      { key: "custom", label: tr("view.custom"), icon: "sliders", items: [] },
    ];

    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        if (!t.repeat) continue;
        if (hideDone && t.status !== " ") continue;
        if (!matchesQuery(ctx, t)) continue;
        const r = canonicalRepeat(t.repeat);
        const bucket = buckets.find((b) => b.key === r) || buckets[buckets.length - 1];
        bucket.items.push({ list: l, task: t });
      }
    }

    for (const b of buckets) {
      if (b.key === "every year" && !b.items.length) continue;
      const col = board.createDiv("sx-col");
      const head = col.createDiv("sx-col-head");
      setIcon(head.createSpan("sx-col-head-ic"), b.icon);
      head.createSpan("sx-col-name").setText(b.label);
      colCount(head, b.items.filter((x) => x.task.status === " ").length);

      if (b.key !== "custom") {
        addSectionAddButton(head, tr("view.newRecurringTask", { label: b.label }), () =>
          ctx.openContextAddModal({ dateStr: today(), repeat: b.key })
        );
      }

      const body = col.createDiv("sx-col-body");
      body.dataset.scrollKey = `repeat:${b.key}`;
      TaskGroup.render(ctx, body, ctx.sortRows(b.items), `repeat:${b.key}`);
    }
  }
}
