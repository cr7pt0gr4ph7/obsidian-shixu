<script lang="ts">
  // "Completed by" card of the statistics board: the tabs "Lists", "Tags" and "Weekdays" and the switch "Include
  // repeating tasks". List and tag rows filter like the list names and tag chips of task rows; weekday rows select
  // that weekday for the completed log
  import { listColorClass, listColorVar } from "../../../store";
  import { tr } from "../../../i18n";
  import type { StatsData } from "../../../stats";
  import { icon, tooltip } from "../../attach";
  import type { ShixuViewContext } from "../../context.svelte";
  import { filterTip, keepShiftClickFromSelecting, type ViewFilter } from "../../filters";

  // @tg: implements:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]]
  // @tg: implements:: [[openspec:statistics-and-reports#Completed by tags and weekdays]]
  // @tg: implements:: [[openspec:statistics-and-reports#Repeating tasks in the breakdowns]]
  // @tg: implements:: [[openspec:statistics-and-reports#Filtering from the breakdowns]]
  let { ctx, s }: { ctx: ShixuViewContext; s: StatsData } = $props();

  const TABS = [
    { key: "lists", label: () => tr("stats.tabLists") },
    { key: "tags", label: () => tr("stats.tabTags") },
    { key: "weekdays", label: () => tr("stats.tabWeekdays") },
  ] as const;

  // The same click handling as the tag chips and list names of task rows
  function filterBy(ev: MouseEvent, kind: ViewFilter["kind"], value: string) {
    ctx.filterBy(ev, kind, value);
  }

  function selectWeekday(day: number) {
    const sel = ctx.statsSelection;
    ctx.statsSelection = sel?.kind === "weekday" && sel.day === day ? null : { kind: "weekday", day };
  }
</script>

<div class="sx-stats-card sx-completed-by">
  <div class="sx-stats-card-head">
    <div class="sx-stats-card-title">{tr("stats.completedBy")}</div>
    <div class="sx-seg-group sx-stats-tabs" role="tablist">
      {#each TABS as t (t.key)}
        <button class="sx-seg-btn" role="tab" class:is-on={ctx.statsTab === t.key} aria-selected={ctx.statsTab === t.key} onclick={() => (ctx.statsTab = t.key)}
          >{t.label()}</button
        >
      {/each}
    </div>
  </div>

  {#if ctx.statsTab === "lists"}
    <div class="sx-list-stat-rows">
      {#each s.lists as l (l.name)}
        <button
          class="sx-list-stat-row sx-stats-filter-row"
          class:is-negating={ctx.negateHeld}
          {@attach tooltip(filterTip(ctx, "list", l.name))}
          onmouseenter={(ev) => ctx.trackNegate(ev)}
          onmousedown={keepShiftClickFromSelecting}
          onclick={(ev) => filterBy(ev, "list", l.name)}
        >
          <span class="sx-list-stat-left"
            ><span class="sx-list-ic {listColorClass(l.color)}" style:--sx-c={listColorVar(l.color)} {@attach icon(l.icon)}></span><span class="sx-list-stat-name"
              >{l.name}</span
            ></span
          >
          <span class="sx-list-stat-track"><span class="sx-list-stat-fill {listColorClass(l.color)}" style:--sx-c={listColorVar(l.color)} style:width="{l.pct}%"></span></span>
          <span class="sx-list-stat-meta">{tr("stats.listProgress", { open: l.open, donePeriod: l.donePeriod, done: l.done })}</span>
        </button>
      {/each}
    </div>
  {:else if !s.breakdownDone}
    <div class="sx-empty sx-empty-compact">{tr("stats.nothingInPeriod")}</div>
  {:else if ctx.statsTab === "tags"}
    <div class="sx-count-rows sx-tag-rows">
      {#each s.tags as t (t.tag)}
        <button
          class="sx-count-row sx-stats-filter-row"
          class:is-negating={ctx.negateHeld}
          data-tag={t.tag}
          {@attach tooltip(filterTip(ctx, "tag", t.tag))}
          onmouseenter={(ev) => ctx.trackNegate(ev)}
          onmousedown={keepShiftClickFromSelecting}
          onclick={(ev) => filterBy(ev, "tag", t.tag)}
        >
          <span class="sx-count-name">#{t.tag}</span><span class="sx-count-track"><span class="sx-count-fill" style:width="{t.width}%"></span></span><span
            class="sx-count-val">{t.count}</span
          >
        </button>
      {/each}
      {#if s.moreTags}<div class="sx-count-more">{tr("stats.moreTags", { count: s.moreTags })}</div>{/if}
    </div>
  {:else}
    <div class="sx-count-rows sx-weekday-rows">
      {#each s.weekdays as d (d.day)}
        {@const on = ctx.statsSelection?.kind === "weekday" && ctx.statsSelection.day === d.day}
        <button class="sx-count-row" class:is-selected={on} aria-pressed={on} {@attach tooltip(tr("stats.selectTip"))} onclick={() => selectWeekday(d.day)}>
          <span class="sx-count-name">{d.label}</span><span class="sx-count-track"><span class="sx-count-fill" style:width="{d.width}%"></span></span><span
            class="sx-count-val">{d.count}</span
          >
        </button>
      {/each}
    </div>
  {/if}

  <label class="sx-stats-switch"
    ><input type="checkbox" checked={ctx.statsIncludeRepeating} onchange={(e) => (ctx.statsIncludeRepeating = e.currentTarget.checked)} /><span
      >{tr("stats.includeRepeating")}</span
    ></label
  >
</div>
