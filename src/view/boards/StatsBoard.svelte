<script lang="ts">
  // Statistics board: KPI cards, completion trend, open tasks by quadrant, progress by list and this week's completed log
  import { listColorClass, listColorVar } from "../../store";
  import { tr } from "../../i18n";
  import { computeStats } from "../../stats";
  import { icon, tooltip } from "../attach";
  import type { ShixuViewContext } from "../context.svelte";
  import { copyDailyReport, copyWeeklyReport } from "../header/actions";

  // @tg: implements:: [[openspec:statistics-and-reports#Statistics header]] {reviewed: "fp:0dce6c62d682"}
  // @tg: implements:: [[openspec:statistics-and-reports#KPI cards]] {reviewed: "fp:0dce6c62d682"}
  // @tg: implements:: [[openspec:statistics-and-reports#Streak and open tasks cards]] {reviewed: "fp:0dce6c62d682"}
  // @tg: implements:: [[openspec:statistics-and-reports#Trend chart]] {reviewed: "fp:0dce6c62d682"}
  // @tg: implements:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]] {reviewed: "fp:0dce6c62d682"}
  // @tg: implements:: [[openspec:statistics-and-reports#This week's log]] {reviewed: "fp:0dce6c62d682"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const s = $derived.by(() => {
    void ctx.rev;
    return computeStats(ctx.store, ctx.statsTrendDays, undefined, (t) => ctx.inActiveContext(t));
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

  <div class="sx-stats-grid">
    <div class="sx-stats-card">
      <div class="sx-stats-card-head">
        <div class="sx-stats-card-title">{tr("stats.trendTitle", { trendDays: s.trendDays })}</div>
        <div class="sx-seg-group sx-stats-range-seg">
          {#each [14, 30] as const as d (d)}
            <button class="sx-seg-btn" class:is-on={s.trendDays === d} onclick={() => (ctx.statsTrendDays = d)}
              >{tr("stats.trendRangeDays", { d })}</button
            >
          {/each}
        </div>
      </div>
      <div class="sx-bar-chart" class:is-dense={s.trendDays === 30}>
        {#each s.trend as day (day.date)}
          <div class="sx-bar-col" class:is-today={day.date === s.now} {@attach tooltip(tr("stats.trendBarTooltip", { date: day.date, count: day.count }), { placement: "top" })}>
            <div class="sx-bar-val">{day.showValue ? day.count : ""}</div>
            <div class="sx-bar-track"><div class="sx-bar-fill" class:is-zero={day.count === 0} style:height={day.height}></div></div>
            <div class="sx-bar-lbl">{day.label}</div>
          </div>
        {/each}
      </div>
    </div>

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
  </div>

  <div class="sx-stats-card">
    <div class="sx-stats-card-title">{tr("stats.progressByList")}</div>
    <div class="sx-list-stat-rows">
      {#each s.lists as l (l.name)}
        <div class="sx-list-stat-row">
          <div class="sx-list-stat-left">
            <span class="sx-list-ic {listColorClass(l.color)}" style:--sx-c={listColorVar(l.color)} {@attach icon(l.icon)}></span><span class="sx-list-stat-name">{l.name}</span>
          </div>
          <div class="sx-list-stat-track"><div class="sx-list-stat-fill {listColorClass(l.color)}" style:--sx-c={listColorVar(l.color)} style:width="{l.pct}%"></div></div>
          <span class="sx-list-stat-meta">{tr("stats.listProgress", { open: l.open, done30: l.done30, done: l.done })}</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- Timeline of tasks completed this week -->
  <div class="sx-stats-card">
    <div class="sx-stats-card-title">{tr("stats.completedThisWeek")}</div>
    {#if s.log.length}
      <div class="sx-done-log">
        {#each s.log as day (day.date)}
          <div class="sx-done-log-day">
            <div class="sx-done-log-date">{day.label}</div>
            <div class="sx-done-log-items">
              {#each day.items as it, i (i)}
                <div class="sx-done-log-row">
                  <span class="sx-done-log-check {listColorClass(it.color)}" style:--sx-c={listColorVar(it.color)}>✓</span><span class="sx-done-log-title">{it.title}</span>
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="sx-empty sx-empty-compact">{tr("stats.nothingCompletedThisWeek")}</div>
    {/if}
  </div>
</div>
