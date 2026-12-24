<script lang="ts">
  // Completed log of the statistics board: the tasks completed in the period by day, newest first, 50 at a time,
  // narrowed by a selection in the chart or the "Weekdays" tab (shown as a removable pill). A click opens a task
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { tr } from "@quiet-tasks/i18n";
  import { selectionLabel, type StatsData } from "#obsidian-plugin/features/statistics/stats";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import { STATS_LOG_PAGE, type QxViewContext } from "#obsidian-plugin/view/context.svelte.js";

  // @tg: implements:: [[openspec:statistics-and-reports#Completed log]]
  // @tg: implements:: [[openspec:statistics-and-reports#Log selection]]
  // @tg: implements:: [[openspec:statistics-and-reports#Opening a task from the completed log]]
  let { ctx, s }: { ctx: QxViewContext; s: StatsData } = $props();

  const shown = $derived(s.log.reduce((n, d) => n + d.items.length, 0));
  const pill = $derived(ctx.statsSelection ? `${selectionLabel(ctx.statsSelection)} ×` : "");
</script>

<div class="qx-stats-card qx-log-card">
  <div class="qx-stats-card-head">
    <div class="qx-stats-card-title">{tr("stats.completedLog")}</div>
    {#if pill}
      <button class="qx-filter-pill is-active qx-log-pill" {@attach tooltip(tr("view.removeFilterTip", { filter: pill.slice(0, -2) }))} onclick={() => (ctx.statsSelection = null)}
        >{pill}</button
      >
    {/if}
  </div>
  {#if s.log.length}
    <div class="qx-done-log">
      {#each s.log as day (day.date)}
        <div class="qx-done-log-day">
          <div class="qx-done-log-date">{day.label}</div>
          <div class="qx-done-log-items">
            {#each day.items as it (it.id)}
              <button class="qx-done-log-row" onclick={() => (ctx.selectedId = it.id)}
                ><span class="qx-done-log-check {listColorClass(it.color)}" style:--qx-c={listColorVar(it.color)}>✓</span><span class="qx-done-log-title">{it.title}</span></button
              >
            {/each}
          </div>
        </div>
      {/each}
    </div>
    {#if shown < s.logTotal}
      <button class="qx-btn qx-log-more" onclick={() => (ctx.statsLogLimit += STATS_LOG_PAGE)}>{tr("stats.showMore", { count: STATS_LOG_PAGE })}</button>
    {/if}
  {:else}
    <div class="qx-empty qx-empty-compact">{tr("stats.nothingInPeriod")}</div>
  {/if}
</div>
