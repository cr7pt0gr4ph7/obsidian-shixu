<script lang="ts">
  // "Activity": the activity log by day, newest first; batch entries expand to their tasks, date, status and list
  // changes can be reverted, and a task's title opens it
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { tr } from "@quiet-tasks/i18n";
  import { changeText, describeEntry } from "@quiet-tasks/task-store/history/describe";
  import type { LogEntry } from "@quiet-tasks/task-store/history/log";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { canRevert, openFromLog, openableRecords, revertLogEntry } from "#obsidian-plugin/view/history";
  import { toggleIn } from "@quiet-tasks/utilities/collections";

  // @tg: implements:: [[openspec:activity-log#Activity section]]
  // @tg: implements:: [[openspec:activity-log#Opening a task from the log]]
  let { ctx }: { ctx: QxViewContext } = $props();

  interface Item {
    key: string;
    entry: LogEntry;
    text: string;
    batch: boolean;
    list: string | null;
    color: string | null;
  }

  const days = $derived.by(() => {
    void ctx.rev;
    const q = ctx.historyQuery.trim().toLowerCase();
    const out: { day: string; items: Item[] }[] = [];
    for (const d of [...ctx.logDays].reverse()) {
      const items: Item[] = [];
      d.lines.forEach((l, i) => {
        if (l.kind !== "entry") return;
        const e = l.entry;
        const text = describeEntry(e);
        if (q && !text.toLowerCase().includes(q) && !e.tasks.some((t) => t.title.toLowerCase().includes(q))) return;
        const list = e.kind === "move" || e.kind === "restore" ? (e.fields.to ?? e.fields.list ?? null) : (e.fields.list ?? null);
        items.push({
          key: `${d.day}#${i}`,
          entry: e,
          text,
          batch: e.tasks.length > 0,
          list,
          color: list && ctx.store.list(list) ? ctx.store.colorOf(list) : null,
        });
      });
      items.reverse();
      if (items.length) out.push({ day: d.day, items });
    }
    return out;
  });

  /** A task's values before and after the change of a batch entry, e.g. `2026-12-18 → 2026-12-20` or `from Home` */
  function taskChange(e: LogEntry, i: number): string {
    const f = e.tasks[i]?.fields ?? {};
    if (e.kind === "move") return changeText("move", { from: f.from });
    return changeText(e.kind, { ...f, ...(f.to === undefined && e.fields.to !== undefined ? { to: e.fields.to } : {}) });
  }

  function toggle(key: string) {
    toggleIn(ctx.expandedLogEntries, key);
  }
</script>

<div class="qx-history qx-activity" data-scroll-key="activity:main">
  {#if !days.length}
    <Empty icon="history" text={ctx.historyQuery.trim() ? tr("history.noMatches") : tr("activity.emptyMessage")} />
  {:else}
    {#each days as d (d.day)}
      <div class="qx-history-day" data-day={d.day}>
        <div class="qx-history-day-head">{d.day}</div>
        {#each d.items as it (it.key)}
          {@const open = ctx.expandedLogEntries.has(it.key)}
          {@const recs = openableRecords(it.entry)}
          <div class="qx-history-row qx-log-entry" class:is-open={open} data-kind={it.entry.kind}>
            <span class="qx-log-time">{it.entry.time}</span>
            <div class="qx-history-main">
              {#if it.batch}
                <button class="qx-log-text qx-log-toggle" aria-expanded={open} onclick={() => toggle(it.key)}
                  ><span class="qx-log-caret" {@attach icon(open ? "chevron-down" : "chevron-right")}></span>{it.text}</button
                >
              {:else if recs.length}
                <button class="qx-log-text qx-log-open" onclick={() => openFromLog(ctx, it.entry, recs[0])}>{it.text}</button>
              {:else}
                <span class="qx-log-text">{it.text}</span>
              {/if}
              {#if it.list}
                <span class="qx-history-list {it.color ? listColorClass(it.color) : 'is-gone'}" style:--qx-c={it.color ? listColorVar(it.color) : undefined}
                  >{it.list}</span
                >
              {/if}
              {#if !it.batch && changeText(it.entry.kind, it.entry.fields)}
                <span class="qx-log-change">{changeText(it.entry.kind, it.entry.fields)}</span>
              {/if}
              {#if it.batch && open}
                <ul class="qx-log-tasks">
                  {#each recs as r, i (i)}
                    <li class="qx-log-task">
                      <button class="qx-log-open" onclick={() => openFromLog(ctx, it.entry, r)}>{r.title}</button>
                      {#if it.entry.tasks[i]?.fields.list}<span class="qx-history-list">{it.entry.tasks[i].fields.list}</span>{/if}
                      {#if taskChange(it.entry, i)}<span class="qx-log-change">{taskChange(it.entry, i)}</span>{/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
            {#if canRevert(it.entry)}
              <div class="qx-history-actions">
                <button class="qx-btn qx-revert-btn" {@attach tooltip(tr("activity.revert"))} onclick={() => revertLogEntry(ctx, it.entry, d.day)}
                  ><span class="qx-btn-ic" {@attach icon("rotate-ccw")}></span><span class="qx-btn-label">{tr("activity.revert")}</span></button
                >
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/each}
  {/if}
</div>
