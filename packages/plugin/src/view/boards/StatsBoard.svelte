<script lang="ts">
  // Statistics board: KPI cards and open tasks by quadrant for the present, then the period bar, the chart or year
  // heatmap, the "Completed by" card and the completed log of the chosen period
  import { tr } from "../../i18n";
  import { computeFocusStats, computeStats } from "../../stats";
  import { icon, tooltip } from "../attach";
  import type { ShixuViewContext } from "../context.svelte";
  import { matchesFilters } from "../filters";
  import { copyDailyReport, copyWeeklyReport } from "../header/actions";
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
  let { ctx }: { ctx: ShixuViewContext } = $props();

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

<div class="sx-stats" data-scroll-key="stats:main">
  <div class="sx-stats-top">
    <div class="sx-stats-intro">
      <div class="sx-stats-heading">{tr("stats.productivityReview")}</div>
      <div class="sx-stats-sub">{s.subtitle}</div>
    </div>
    <div class="sx-stats-actions">
      <button class="sx-btn" onclick={() => void copyDailyReport(ctx.store)}
        ><span class="sx-btn-ic" {@attach icon("copy")}></span><span>{tr("stats.copyDailyReport")}</span></button
      ><button class="sx-btn-primary" onclick={() => void copyWeeklyReport(ctx.store)}
        ><span class="sx-btn-ic" {@attach icon("copy")}></span><span>{tr("stats.copyWeeklyReport")}</span></button
      >
    </div>
  </div>

  <div class="sx-kpi-grid">
    {#each s.kpis as k (k.icon)}
      <div class="sx-kpi-card is-{k.tone}">
        <div class="sx-kpi-head"><span class="sx-kpi-label">{k.label}</span><span class="sx-kpi-ic" {@attach icon(k.icon)}></span></div>
        <div class="sx-kpi-val">{k.value}</div>
        <div class="sx-kpi-sub">{k.sub}</div>
      </div>
    {/each}
  </div>
  {#if s.records}
    <div class="sx-stats-records">
      {tr("stats.recordsLongest", { count: s.records.longest })} · {tr("stats.recordsBest", { best: s.records.best })}
    </div>
  {/if}

  {#if focus}
    <div class="sx-stats-card sx-focus-stats">
      <div class="sx-stats-card-title">{tr("stats.focusedTime")}</div>
      <div class="sx-focus-stats-top">
        <div class="sx-focus-stat sx-focus-stat-today">
          <div class="sx-focus-stat-label">{tr("stats.focusedToday")}</div>
          <div class="sx-focus-stat-val">{focus.today}</div>
        </div>
        <div class="sx-focus-stat sx-focus-stat-week">
          <div class="sx-focus-stat-label">{tr("stats.focusedThisWeek")}</div>
          <div class="sx-focus-stat-val">{focus.thisWeek}</div>
          <div class="sx-focus-stat-sub">{tr("stats.focusedLastWeek", { time: focus.lastWeek })}</div>
        </div>
      </div>
      <div class="sx-focus-stats-cols">
        <div class="sx-focus-stats-col sx-focus-by-list">
          <div class="sx-focus-stat-label">{tr("stats.focusedByList")}</div>
          {#each focus.lists as l (l.name)}
            <div class="sx-focus-stat-row"><span class="sx-focus-stat-name">{l.name}</span><span class="sx-focus-stat-time">{l.time}</span></div>
          {/each}
        </div>
        <div class="sx-focus-stats-col sx-focus-by-tag">
          <div class="sx-focus-stat-label">{tr("stats.focusedByTag")}</div>
          {#each focus.tags as g (g.tag ?? "")}
            <div class="sx-focus-stat-row"><span class="sx-focus-stat-name">{g.tag === null ? tr("stats.noTag") : `#${g.tag}`}</span><span class="sx-focus-stat-time">{g.time}</span></div>
          {/each}
        </div>
      </div>
    </div>
  {/if}

  <div class="sx-stats-card">
    <div class="sx-stats-card-title">{tr("stats.openTasksByQuadrant")}</div>
    <div class="sx-stack-bar">
      {#each s.quadrants as q (q.color)}
        {#if q.count}
          <div
            class="sx-stack-seg"
            style:width="{q.width}%"
            style:background={q.color}
            {@attach tooltip(tr("stats.quadrantTooltip", { name: q.name, count: q.count }))}
          ></div>
        {/if}
      {/each}
    </div>
    <div class="sx-quad-stat-list">
      {#each s.quadrants as q (q.color)}
        <div class="sx-quad-stat-row">
          <span class="sx-quad-stat-dot" style:background={q.color}></span><span class="sx-quad-stat-name">{q.name}</span><span
            class="sx-quad-stat-val">{tr("stats.quadrantCount", { count: q.count, pct: q.pct })}</span
          >
        </div>
      {/each}
    </div>
  </div>

  <StatsPeriodBar {ctx} {s} />
  <StatsChart {ctx} {s} />
  <div class="sx-stats-grid">
    <StatsCompletedBy {ctx} {s} />
    <StatsLog {ctx} {s} />
  </div>
</div>
