<script lang="ts">
  // "Activity": the activity log by day, newest first; batch entries expand to their tasks, date, status and list
  // changes can be reverted, and a task's title opens it
  import { listColorClass, listColorVar } from "../../store";
  import { tr } from "../../i18n";
  import { changeText, describeEntry } from "../../history/describe";
  import type { LogEntry } from "../../history/log";
  import { icon, tooltip } from "../attach";
  import Empty from "../Empty.svelte";
  import type { ShixuViewContext } from "../context.svelte";
  import { canRevert, openFromLog, openableRecords, revertLogEntry } from "../history";

  // @tg: implements:: [[openspec:activity-log#Activity section]]
  // @tg: implements:: [[openspec:activity-log#Opening a task from the log]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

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
    if (ctx.expandedLogEntries.has(key)) ctx.expandedLogEntries.delete(key);
    else ctx.expandedLogEntries.add(key);
  }
</script>

<div class="sx-history sx-activity" data-scroll-key="activity:main">
  {#if !days.length}
    <Empty icon="history" text={ctx.historyQuery.trim() ? tr("history.noMatches") : tr("activity.emptyMessage")} />
  {:else}
    {#each days as d (d.day)}
      <div class="sx-history-day" data-day={d.day}>
        <div class="sx-history-day-head">{d.day}</div>
        {#each d.items as it (it.key)}
          {@const open = ctx.expandedLogEntries.has(it.key)}
          {@const recs = openableRecords(it.entry)}
          <div class="sx-history-row sx-log-entry" class:is-open={open} data-kind={it.entry.kind}>
            <span class="sx-log-time">{it.entry.time}</span>
            <div class="sx-history-main">
              {#if it.batch}
                <button class="sx-log-text sx-log-toggle" aria-expanded={open} onclick={() => toggle(it.key)}
                  ><span class="sx-log-caret" {@attach icon(open ? "chevron-down" : "chevron-right")}></span>{it.text}</button
                >
              {:else if recs.length}
                <button class="sx-log-text sx-log-open" onclick={() => openFromLog(ctx, it.entry, recs[0])}>{it.text}</button>
              {:else}
                <span class="sx-log-text">{it.text}</span>
              {/if}
              {#if it.list}
                <span class="sx-history-list {it.color ? listColorClass(it.color) : 'is-gone'}" style:--sx-c={it.color ? listColorVar(it.color) : undefined}
                  >{it.list}</span
                >
              {/if}
              {#if !it.batch && changeText(it.entry.kind, it.entry.fields)}
                <span class="sx-log-change">{changeText(it.entry.kind, it.entry.fields)}</span>
              {/if}
              {#if it.batch && open}
                <ul class="sx-log-tasks">
                  {#each recs as r, i (i)}
                    <li class="sx-log-task">
                      <button class="sx-log-open" onclick={() => openFromLog(ctx, it.entry, r)}>{r.title}</button>
                      {#if it.entry.tasks[i]?.fields.list}<span class="sx-history-list">{it.entry.tasks[i].fields.list}</span>{/if}
                      {#if taskChange(it.entry, i)}<span class="sx-log-change">{taskChange(it.entry, i)}</span>{/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
            {#if canRevert(it.entry)}
              <div class="sx-history-actions">
                <button class="sx-btn sx-revert-btn" {@attach tooltip(tr("activity.revert"))} onclick={() => revertLogEntry(ctx, it.entry)}
                  ><span class="sx-btn-ic" {@attach icon("rotate-ccw")}></span><span class="sx-btn-label">{tr("activity.revert")}</span></button
                >
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/each}
  {/if}
</div>
