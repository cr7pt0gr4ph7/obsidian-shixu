<script lang="ts">
  // "Completed by" card of the statistics board: the tabs "Lists", "Tags", "Contexts" (while there are contexts) and
  // "Weekdays" and the switch "Include repeating tasks". List and tag rows filter like the list names and tag chips of
  // task rows; context rows choose the context as in the sidebar; weekday rows select that weekday for the completed log
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { tr } from "@quiet-tasks/i18n";
  import type { StatsContextRow, StatsData } from "@quiet-tasks/task-views/stats";
  import { sameContextChoice } from "@quiet-tasks/task-views/contexts";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import Checkbox from "@quiet-tasks/ui-controls/Checkbox.svelte";
  import Segmented from "@quiet-tasks/ui-controls/Segmented.svelte";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { filterTip, keepShiftClickFromSelecting, type ViewFilter } from "#obsidian-plugin/view/filters";

  // @tg: implements:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]]
  // @tg: implements:: [[openspec:statistics-and-reports#Completed by tags and weekdays]]
  // @tg: implements:: [[openspec:statistics-and-reports#Completed by contexts]]
  // @tg: implements:: [[openspec:statistics-and-reports#Repeating tasks in the breakdowns]]
  // @tg: implements:: [[openspec:statistics-and-reports#Filtering from the breakdowns]]
  let { ctx, s }: { ctx: QxViewContext; s: StatsData } = $props();

  const TABS = [
    { key: "lists", label: () => tr("stats.tabLists") },
    { key: "tags", label: () => tr("stats.tabTags") },
    { key: "contexts", label: () => tr("stats.tabContexts") },
    { key: "weekdays", label: () => tr("stats.tabWeekdays") },
  ] as const;

  const tabs = $derived(TABS.filter((t) => t.key !== "contexts" || s.contexts));
  // "Lists" again when the last context is deleted while "Contexts" is chosen
  const tab = $derived(ctx.statsTab === "contexts" && !s.contexts ? "lists" : ctx.statsTab);
  const chosen = $derived.by(() => {
    void ctx.rev;
    return ctx.chosenContexts();
  });

  // The same click handling as the tag chips and list names of task rows
  function filterBy(ev: MouseEvent, kind: ViewFilter["kind"], value: string) {
    ctx.filterBy(ev, kind, value);
  }

  const isChosen = (c: StatsContextRow) => chosen.some((f) => !f.negated && sameContextChoice(f, c.choice));

  function contextTip(c: StatsContextRow): string {
    if (ctx.negateHeld) return c.choice.kind === "context" ? tr("stats.contextNotTip", { name: c.name }) : tr("stats.unassignedNotTip");
    if (chosen.length === 1 && isChosen(c)) return tr("view.clearContext");
    return c.choice.kind === "context" ? tr("stats.contextTip", { name: c.name }) : tr("stats.unassignedTip");
  }

  function selectWeekday(day: number) {
    const sel = ctx.statsSelection;
    ctx.statsSelection = sel?.kind === "weekday" && sel.day === day ? null : { kind: "weekday", day };
  }
</script>

<div class="qx-stats-card qx-completed-by">
  <div class="qx-stats-card-head">
    <div class="qx-stats-card-title">{tr("stats.completedBy")}</div>
    <Segmented class="qx-stats-tabs" tabs segments={tabs.map((t) => ({ value: t.key, label: t.label() }))} selected={tab} onSelect={(key) => (ctx.statsTab = key)} />
  </div>

  {#if tab === "lists"}
    <div class="qx-list-stat-rows">
      {#each s.lists as l (l.name)}
        <button
          class="qx-list-stat-row qx-stats-filter-row"
          class:is-negating={ctx.negateHeld}
          {@attach tooltip(filterTip(ctx, "list", l.name))}
          onmouseenter={(ev) => ctx.trackNegate(ev)}
          onmousedown={keepShiftClickFromSelecting}
          onclick={(ev) => filterBy(ev, "list", l.name)}
        >
          <span class="qx-list-stat-left"
            ><span class="qx-list-ic {listColorClass(l.color)}" style:--qx-c={listColorVar(l.color)} {@attach icon(l.icon)}></span><span class="qx-list-stat-name"
              >{l.name}</span
            ></span
          >
          <span class="qx-list-stat-track"><span class="qx-list-stat-fill {listColorClass(l.color)}" style:--qx-c={listColorVar(l.color)} style:width="{l.pct}%"></span></span>
          <span class="qx-list-stat-meta">{tr("stats.listProgress", { open: l.open, donePeriod: l.donePeriod, done: l.done })}</span>
        </button>
      {/each}
    </div>
  {:else if !s.breakdownDone}
    <div class="qx-empty qx-empty-compact">{tr("stats.nothingInPeriod")}</div>
  {:else if tab === "tags"}
    <div class="qx-count-rows qx-tag-rows">
      {#each s.tags as t (t.tag)}
        <button
          class="qx-count-row qx-stats-filter-row"
          class:is-negating={ctx.negateHeld}
          data-tag={t.tag}
          {@attach tooltip(filterTip(ctx, "tag", t.tag))}
          onmouseenter={(ev) => ctx.trackNegate(ev)}
          onmousedown={keepShiftClickFromSelecting}
          onclick={(ev) => filterBy(ev, "tag", t.tag)}
        >
          <span class="qx-count-name">#{t.tag}</span><span class="qx-count-track"><span class="qx-count-fill" style:width="{t.width}%"></span></span><span
            class="qx-count-val">{t.count}</span
          >
        </button>
      {/each}
      {#if s.moreTags}<div class="qx-count-more">{tr("stats.moreTags", { count: s.moreTags })}</div>{/if}
    </div>
  {:else if tab === "contexts"}
    <div class="qx-count-rows qx-context-rows">
      {#each s.contexts ?? [] as c (`${c.choice.kind}:${c.name}`)}
        {@const on = isChosen(c)}
        <button
          class="qx-count-row qx-stats-filter-row"
          class:is-selected={on}
          class:is-negating={ctx.negateHeld}
          aria-pressed={on}
          {@attach tooltip(contextTip(c))}
          onmouseenter={(ev) => ctx.trackNegate(ev)}
          onmousedown={keepShiftClickFromSelecting}
          onclick={(ev) => void ctx.clickContext(ev, c.choice)}
        >
          <span class="qx-list-stat-left"
            ><span class="qx-list-ic {listColorClass(c.color)}" style:--qx-c={listColorVar(c.color)} {@attach icon(c.icon)}></span><span class="qx-list-stat-name"
              >{c.name}</span
            ></span
          ><span class="qx-count-track"
            ><span class="qx-count-fill {listColorClass(c.color)}" style:--qx-c={listColorVar(c.color)} style:width="{c.width}%"></span></span
          ><span class="qx-count-val">{c.count}</span>
        </button>
      {/each}
    </div>
  {:else}
    <div class="qx-count-rows qx-weekday-rows">
      {#each s.weekdays as d (d.day)}
        {@const on = ctx.statsSelection?.kind === "weekday" && ctx.statsSelection.day === d.day}
        <button class="qx-count-row" class:is-selected={on} aria-pressed={on} {@attach tooltip(tr("stats.selectTip"))} onclick={() => selectWeekday(d.day)}>
          <span class="qx-count-name">{d.label}</span><span class="qx-count-track"><span class="qx-count-fill" style:width="{d.width}%"></span></span><span
            class="qx-count-val">{d.count}</span
          >
        </button>
      {/each}
    </div>
  {/if}

  <Checkbox class="qx-stats-switch" label={tr("stats.includeRepeating")} checked={ctx.statsIncludeRepeating} onChange={(on) => (ctx.statsIncludeRepeating = on)} />
</div>
