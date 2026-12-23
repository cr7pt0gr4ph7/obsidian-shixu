<script lang="ts">
  // Completed log of the statistics board: the tasks completed in the period by day, newest first, 50 at a time,
  // narrowed by a selection in the chart or the "Weekdays" tab (shown as a removable pill). A click opens a task
  import { listColorClass, listColorVar } from "../../../store";
  import { tr } from "../../../i18n";
  import { selectionLabel, type StatsData } from "../../../stats";
  import { tooltip } from "../../attach";
  import { STATS_LOG_PAGE, type ShixuViewContext } from "../../context.svelte";

  // @tg: implements:: [[openspec:statistics-and-reports#Completed log]]
  // @tg: implements:: [[openspec:statistics-and-reports#Log selection]]
  // @tg: implements:: [[openspec:statistics-and-reports#Opening a task from the completed log]]
  let { ctx, s }: { ctx: ShixuViewContext; s: StatsData } = $props();

  const shown = $derived(s.log.reduce((n, d) => n + d.items.length, 0));
  const pill = $derived(ctx.statsSelection ? `${selectionLabel(ctx.statsSelection)} ×` : "");
</script>

<div class="sx-stats-card sx-log-card">
  <div class="sx-stats-card-head">
    <div class="sx-stats-card-title">{tr("stats.completedLog")}</div>
    {#if pill}
      <button class="sx-filter-pill is-active sx-log-pill" {@attach tooltip(tr("view.removeFilterTip", { filter: pill.slice(0, -2) }))} onclick={() => (ctx.statsSelection = null)}
        >{pill}</button
      >
    {/if}
  </div>
  {#if s.log.length}
    <div class="sx-done-log">
      {#each s.log as day (day.date)}
        <div class="sx-done-log-day">
          <div class="sx-done-log-date">{day.label}</div>
          <div class="sx-done-log-items">
            {#each day.items as it (it.id)}
              <button class="sx-done-log-row" onclick={() => (ctx.selectedId = it.id)}
                ><span class="sx-done-log-check {listColorClass(it.color)}" style:--sx-c={listColorVar(it.color)}>✓</span><span class="sx-done-log-title">{it.title}</span></button
              >
            {/each}
          </div>
        </div>
      {/each}
    </div>
    {#if shown < s.logTotal}
      <button class="sx-btn sx-log-more" onclick={() => (ctx.statsLogLimit += STATS_LOG_PAGE)}>{tr("stats.showMore", { count: STATS_LOG_PAGE })}</button>
    {/if}
  {:else}
    <div class="sx-empty sx-empty-compact">{tr("stats.nothingInPeriod")}</div>
  {/if}
</div>
