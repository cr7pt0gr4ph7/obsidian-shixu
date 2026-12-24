<script lang="ts">
  // Period bar of the statistics board: the kind of period, ‹ label › and "This …" (or "From" / "To" for a custom
  // range), "Show previous period" and, for a year, "Copy year in review"
  import { tr } from "@quiet-tasks/i18n";
  import { changePeriodKind, customPeriod, periodContaining, shiftPeriod, type PeriodKind, type StatsData } from "#obsidian-plugin/features/statistics/stats";
  import { today } from "@quiet-tasks/utilities/dates";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { copyYearReview } from "#obsidian-plugin/view/header/actions";
  import Checkbox from "@quiet-tasks/ui-controls/Checkbox.svelte";
  import LabelButton from "@quiet-tasks/ui-controls/LabelButton.svelte";
  import Segmented from "@quiet-tasks/ui-controls/Segmented.svelte";

  // @tg: implements:: [[openspec:statistics-and-reports#Statistics period]]
  // @tg: implements:: [[openspec:statistics-and-reports#Previous period in the chart]]
  // @tg: implements:: [[openspec:statistics-and-reports#Year in review]]
  let { ctx, s }: { ctx: QxViewContext; s: StatsData } = $props();

  const KINDS: PeriodKind[] = ["week", "month", "quarter", "year", "custom"];
  const p = $derived(s.period);

  function chooseKind(kind: PeriodKind) {
    if (kind !== p.kind) ctx.setStatsPeriod(changePeriodKind(p, kind, today()));
  }

  function setDate(which: "start" | "end", value: string) {
    if (!value) return;
    ctx.setStatsPeriod(which === "start" ? customPeriod(value, p.end) : customPeriod(p.start, value));
  }
</script>

<div class="qx-period-bar">
  <Segmented class="qx-period-kinds" segments={KINDS.map((k) => ({ value: k, label: tr(`stats.periodKind.${k}`) }))} selected={p.kind} onSelect={chooseKind} />
  {#if p.kind === "custom"}
    <div class="qx-period-range">
      <label class="qx-period-date"
        ><span>{tr("stats.rangeFrom")}</span><input type="date" class="qx-period-from" value={p.start} onchange={(e) => setDate("start", e.currentTarget.value)} /></label
      ><label class="qx-period-date"
        ><span>{tr("stats.rangeTo")}</span><input type="date" class="qx-period-to" value={p.end} onchange={(e) => setDate("end", e.currentTarget.value)} /></label
      >
    </div>
  {:else}
    {@const kind = p.kind}
    <div class="qx-period-nav">
      <button class="qx-period-step qx-period-prev" aria-label={tr("stats.previousPeriod")} onclick={() => ctx.setStatsPeriod(shiftPeriod(p, -1))}>‹</button
      ><span class="qx-period-label">{s.periodLabel}</span><button
        class="qx-period-step qx-period-next"
        aria-label={tr("stats.nextPeriod")}
        disabled={s.current}
        onclick={() => ctx.setStatsPeriod(shiftPeriod(p, 1))}>›</button
      ><button class="qx-btn qx-period-this" onclick={() => ctx.setStatsPeriod(periodContaining(kind, today()))}>{tr(`stats.thisPeriod.${kind}`)}</button>
    </div>
  {/if}
  <Checkbox class="qx-period-toggle" label={tr("stats.showPreviousPeriod")} checked={ctx.statsShowPrevious} disabled={!s.canShowPrevious} onChange={(on) => (ctx.statsShowPrevious = on)} />
  {#if s.heatmap}
    {@const year = s.heatmap.year}
    <LabelButton class="qx-btn qx-year-review-btn" icon="copy" label={tr("stats.copyYearReview")} onclick={() => void copyYearReview(ctx, year)} />
  {/if}
</div>
