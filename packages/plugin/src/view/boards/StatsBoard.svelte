<script lang="ts">
  // Statistics board: KPI cards and open tasks by quadrant for the present, then the period bar, the chart or year
  // heatmap, the "Completed by" card and the completed log of the chosen period
  import { tr } from "#obsidian-plugin/i18n";
  import { computeFocusStats, computeStats } from "#obsidian-plugin/features/statistics/stats";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { matchesFilters } from "#obsidian-plugin/view/filters";
  import { copyDailyReport, copyWeeklyReport } from "#obsidian-plugin/view/header/actions";
  import StatsChart from "./stats/StatsChart.svelte";
  import StatsCompletedBy from "./stats/StatsCompletedBy.svelte";
  import StatsLog from "./stats/StatsLog.svelte";
  import StatsPeriodBar from "./stats/StatsPeriodBar.svelte";

  // @tg: implements:: [[openspec:statistics-and-reports#Statistics header]] {reviewed: "fp:229702d77625"}
  // @tg: implements:: [[openspec:statistics-and-reports#KPI cards]] {reviewed: "fp:229702d77625"}
  // @tg: implements:: [[openspec:statistics-and-reports#Streak and open tasks cards]] {reviewed: "fp:229702d77625"}
  // @tg: implements:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]]
  // @tg: implements:: [[openspec:statistics-and-reports#Statistics filters]]
  // @tg: implements:: [[openspec:statistics-and-reports#Personal records]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const s = $derived.by(() => {
    void ctx.rev;
    return computeStats(ctx.store, {
      period: ctx.statsShownPeriod(),
      showPrevious: ctx.statsShowPrevious,
      includeRepeating: ctx.statsIncludeRepeating,
      counted: (t, list) => matchesFilters(ctx, t, list),
      hideEmptyLists: ctx.filters.length > 0,
      selection: ctx.statsSelection,
      logLimit: ctx.statsLogLimit,
    });
  });
  // @tg: implements:: [[openspec:statistics-and-reports#Focused time in statistics]]
  const focus = $derived.by(() => {
    void ctx.rev;
    return computeFocusStats(ctx.store.focusEntries);
  });
</script>

<div class="qx-stats" data-scroll-key="stats:main">
  <div class="qx-stats-top">
    <div class="qx-stats-intro">
      <div class="qx-stats-heading">{tr("stats.productivityReview")}</div>
      <div class="qx-stats-sub">{s.subtitle}</div>
    </div>
    <div class="qx-stats-actions">
      <button class="qx-btn" onclick={() => void copyDailyReport(ctx.store)}
        ><span class="qx-btn-ic" {@attach icon("copy")}></span><span>{tr("stats.copyDailyReport")}</span></button
      ><button class="qx-btn-primary" onclick={() => void copyWeeklyReport(ctx.store)}
        ><span class="qx-btn-ic" {@attach icon("copy")}></span><span>{tr("stats.copyWeeklyReport")}</span></button
      >
    </div>
  </div>

  <div class="qx-kpi-grid">
    {#each s.kpis as k (k.icon)}
      <div class="qx-kpi-card is-{k.tone}">
        <div class="qx-kpi-head"><span class="qx-kpi-label">{k.label}</span><span class="qx-kpi-ic" {@attach icon(k.icon)}></span></div>
        <div class="qx-kpi-val">{k.value}</div>
        <div class="qx-kpi-sub">{k.sub}</div>
      </div>
    {/each}
  </div>
  {#if s.records}
    <div class="qx-stats-records">
      {tr("stats.recordsLongest", { count: s.records.longest })} · {tr("stats.recordsBest", { best: s.records.best })}
    </div>
  {/if}

  {#if focus}
    <div class="qx-stats-card qx-focus-stats">
      <div class="qx-stats-card-title">{tr("stats.focusedTime")}</div>
      <div class="qx-focus-stats-top">
        <div class="qx-focus-stat qx-focus-stat-today">
          <div class="qx-focus-stat-label">{tr("stats.focusedToday")}</div>
          <div class="qx-focus-stat-val">{focus.today}</div>
        </div>
        <div class="qx-focus-stat qx-focus-stat-week">
          <div class="qx-focus-stat-label">{tr("stats.focusedThisWeek")}</div>
          <div class="qx-focus-stat-val">{focus.thisWeek}</div>
          <div class="qx-focus-stat-sub">{tr("stats.focusedLastWeek", { time: focus.lastWeek })}</div>
        </div>
      </div>
      <div class="qx-focus-stats-cols">
        <div class="qx-focus-stats-col qx-focus-by-list">
          <div class="qx-focus-stat-label">{tr("stats.focusedByList")}</div>
          {#each focus.lists as l (l.name)}
            <div class="qx-focus-stat-row"><span class="qx-focus-stat-name">{l.name}</span><span class="qx-focus-stat-time">{l.time}</span></div>
          {/each}
        </div>
        <div class="qx-focus-stats-col qx-focus-by-tag">
          <div class="qx-focus-stat-label">{tr("stats.focusedByTag")}</div>
          {#each focus.tags as g (g.tag ?? "")}
            <div class="qx-focus-stat-row"><span class="qx-focus-stat-name">{g.tag === null ? tr("stats.noTag") : `#${g.tag}`}</span><span class="qx-focus-stat-time">{g.time}</span></div>
          {/each}
        </div>
      </div>
    </div>
  {/if}

  <div class="qx-stats-card">
    <div class="qx-stats-card-title">{tr("stats.openTasksByQuadrant")}</div>
    <div class="qx-stack-bar">
      {#each s.quadrants as q (q.color)}
        {#if q.count}
          <div
            class="qx-stack-seg"
            style:width="{q.width}%"
            style:background={q.color}
            {@attach tooltip(tr("stats.quadrantTooltip", { name: q.name, count: q.count }))}
          ></div>
        {/if}
      {/each}
    </div>
    <div class="qx-quad-stat-list">
      {#each s.quadrants as q (q.color)}
        <div class="qx-quad-stat-row">
          <span class="qx-quad-stat-dot" style:background={q.color}></span><span class="qx-quad-stat-name">{q.name}</span><span
            class="qx-quad-stat-val">{tr("stats.quadrantCount", { count: q.count, pct: q.pct })}</span
          >
        </div>
      {/each}
    </div>
  </div>

  <StatsPeriodBar {ctx} {s} />
  <StatsChart {ctx} {s} />
  <div class="qx-stats-grid">
    <StatsCompletedBy {ctx} {s} />
    <StatsLog {ctx} {s} />
  </div>
</div>
