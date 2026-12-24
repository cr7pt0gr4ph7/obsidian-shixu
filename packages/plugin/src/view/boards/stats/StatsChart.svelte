<script lang="ts">
  // Chart card of the statistics board: the period summary, then a bar per day, week or month, or the year heatmap
  // ("Months" or "Weeks" layout). A click or tap shows a bar's or day's text under the chart and selects it for the
  // completed log
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { tr } from "#obsidian-plugin/i18n";
  import { sameSelection, type LogSelection, type StatsBar, type StatsData, type StatsHeatCell } from "#obsidian-plugin/features/statistics/stats";
  import { tooltip } from "#obsidian-plugin/view/attach";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";

  // @tg: implements:: [[openspec:statistics-and-reports#Trend chart]]
  // @tg: implements:: [[openspec:statistics-and-reports#Period summary]]
  // @tg: implements:: [[openspec:statistics-and-reports#Year heatmap]]
  // @tg: implements:: [[openspec:statistics-and-reports#Log selection]]
  let { ctx, s }: { ctx: QxViewContext; s: StatsData } = $props();

  const periodKey = $derived(`${s.period.kind}:${s.period.start}:${s.period.end}`);
  /** Text of the bar or day last clicked, for the period it was clicked in */
  let valueLine: { period: string; text: string } | null = $state(null);
  const shownValue = $derived(valueLine && valueLine.period === periodKey ? valueLine.text : "");
  const title = $derived(tr(`stats.chartTitle.${s.heatmap ? "year" : (s.bars[0]?.kind ?? "day")}`));

  function select(sel: LogSelection) {
    ctx.statsSelection = sameSelection(ctx.statsSelection, sel) ? null : sel;
  }

  function clickBar(bar: StatsBar) {
    valueLine = { period: periodKey, text: bar.tooltip };
    // The grayed bars of the period before are not part of the period
    if (bar.state === "bar") select({ kind: bar.kind, start: bar.start, end: bar.end });
  }

  function clickDay(cell: StatsHeatCell) {
    valueLine = { period: periodKey, text: cell.tooltip };
    select({ kind: "day", start: cell.date, end: cell.date });
  }

  const isSelected = (start: string, end: string) => {
    const sel = ctx.statsSelection;
    return !!sel && sel.kind !== "weekday" && sel.start === start && sel.end === end;
  };

  /** Scroll the "Weeks" layout to today's column, or to the end of a past year, when it is shown */
  const scrollToFocus: Attachment<HTMLElement> = (el) => {
    const col = untrack(() => el.querySelector<HTMLElement>(`[data-week="${s.heatmap?.focusWeek}"]`));
    if (col) el.scrollLeft = Math.max(0, col.offsetLeft + col.offsetWidth - el.clientWidth + 8);
  };
</script>

<div class="qx-stats-card qx-chart-card">
  <div class="qx-stats-card-head">
    <div class="qx-stats-card-title">{title}</div>
    {#if s.heatmap}
      <div class="qx-seg-group qx-year-layout">
        {#each ["months", "weeks"] as const as l (l)}
          <button class="qx-seg-btn" class:is-on={ctx.statsYearLayout === l} aria-pressed={ctx.statsYearLayout === l} onclick={() => (ctx.statsYearLayout = l)}
            >{tr(l === "months" ? "stats.layoutMonths" : "stats.layoutWeeks")}</button
          >
        {/each}
      </div>
    {/if}
  </div>
  <div class="qx-period-summary">
    <span class="qx-period-done">{s.summary}</span>{#if s.activeDays !== null}<span class="qx-period-active">{tr("view.activeDays", { count: s.activeDays })}</span>{/if}
  </div>

  {#if s.heatmap}
    {@const hm = s.heatmap}
    {#if ctx.statsYearLayout === "months"}
      <div class="qx-yhm qx-yhm-months">
        <div class="qx-yhm-row qx-yhm-head">
          <span class="qx-yhm-label"></span>{#each { length: 31 } as _, i (i)}<span class="qx-yhm-daynum">{i + 1}</span>{/each}
        </div>
        {#each hm.months as m (m.label)}
          <div class="qx-yhm-row">
            <span class="qx-yhm-label">{m.label}</span>{#each m.cells as c (c.date)}{@render cell(c)}{/each}
          </div>
        {/each}
      </div>
    {:else}
      <div class="qx-yhm-scroll" {@attach scrollToFocus}>
        <div class="qx-yhm qx-yhm-weeks">
          {#each hm.weeks as w, wi (w.key)}
            <div class="qx-yhm-col" data-week={wi}>
              <span class="qx-yhm-month">{w.monthLabel}</span>{#each w.cells as c, i (i)}{#if c}{@render cell(c)}{:else}<span class="qx-yhm-cell is-outside"></span>{/if}{/each}
            </div>
          {/each}
        </div>
      </div>
    {/if}
    <div class="qx-yhm-legend">
      <span>{tr("view.heatmapLess")}</span>{#each [0, 1, 2, 3, 4] as l (l)}<span class="qx-yhm-cell hm-{l}"></span>{/each}<span>{tr("view.heatmapMore")}</span>
    </div>
  {:else}
    <div class="qx-bar-chart" class:is-dense={s.bars.length > 14}>
      {#each s.bars as bar (bar.key)}
        {#if bar.state === "empty"}
          <div class="qx-bar-col is-empty">
            <span class="qx-bar-val"></span>
            <span class="qx-bar-track"></span>
            <span class="qx-bar-lbl">{bar.label}</span>
          </div>
        {:else}
          <button
            class="qx-bar-col"
            class:is-today={bar.current}
            class:is-previous={bar.state === "previous"}
            class:is-selected={bar.state === "bar" && isSelected(bar.start, bar.end)}
            aria-pressed={bar.state === "bar" ? isSelected(bar.start, bar.end) : undefined}
            data-start={bar.start}
            {@attach tooltip(bar.tooltip, { placement: "top" })}
            onclick={() => clickBar(bar)}
          >
            <span class="qx-bar-val">{bar.showValue ? bar.count : ""}</span>
            <span class="qx-bar-track"><span class="qx-bar-fill" class:is-zero={bar.count === 0} style:height={bar.height}></span></span>
            <span class="qx-bar-lbl">{bar.label}</span>
          </button>
        {/if}
      {/each}
    </div>
  {/if}
  <div class="qx-chart-value" aria-live="polite">{shownValue}</div>
</div>

{#snippet cell(c: StatsHeatCell)}
  {#if c.future}
    <span class="qx-yhm-cell is-future" data-date={c.date}></span>
  {:else}
    <button
      class="qx-yhm-cell hm-{c.level}"
      class:is-today={c.today}
      class:is-selected={isSelected(c.date, c.date)}
      aria-pressed={isSelected(c.date, c.date)}
      data-date={c.date}
      aria-label={c.tooltip}
      {@attach tooltip(c.tooltip, { placement: "top" })}
      onclick={() => clickDay(c)}
    ></button>
  {/if}
{/snippet}
