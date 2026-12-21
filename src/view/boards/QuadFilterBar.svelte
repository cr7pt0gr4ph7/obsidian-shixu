<script lang="ts">
  import { tooltip } from "../attach";
  // Matrix filter bar: by list, tag, date range, whether a date is set, or a specific day
  import { tr } from "../../i18n";
  import { matchesQuery, type QuadDateFilter } from "../filters";
  import type { ShixuViewContext } from "../context.svelte";
  import { quadDateMatches } from "./quadrant";

  // @tg: implements:: [[openspec:matrix-board#Matrix filters]] {reviewed: "fp:a6e5ec8c3191"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const dateOpts: { key: QuadDateFilter; label: string }[] = [
    { key: "all", label: tr("common.all") },
    { key: "today", label: tr("common.today") },
    { key: "week", label: tr("common.thisWeek") },
    { key: "month", label: tr("common.thisMonth") },
    { key: "overdue", label: tr("common.postponed") },
    { key: "dated", label: tr("view.dated") },
    { key: "undated", label: tr("common.noDate") },
  ];

  const data = $derived.by(() => {
    void ctx.rev;
    return {
      lists: ctx.store.lists.map((l) => l.name),
      tags: ctx.allTags(),
      listValue: ctx.quadListFilter && ctx.store.list(ctx.quadListFilter) ? ctx.quadListFilter : "",
    };
  });
  const filtered = $derived(!!ctx.quadListFilter || ctx.quadDateFilter !== "all" || ctx.quadActionable || ctx.filters.length > 0);
  // Number of tasks matching the filters, shown while any filter is active
  const matched = $derived.by(() => {
    void ctx.rev;
    if (!filtered) return 0;
    const hideDone = !ctx.searchShowsClosed && ctx.hideDone();
    let n = 0;
    for (const l of ctx.store.lists) {
      if (ctx.quadListFilter && l.name !== ctx.quadListFilter) continue;
      for (const t of l.tasks) if ((!hideDone || t.status === " ") && quadDateMatches(ctx, t) && matchesQuery(ctx, t, l.name)) n++;
    }
    return n;
  });

  function setList(ev: Event) {
    ctx.quadListFilter = (ev.currentTarget as HTMLSelectElement).value;
    ctx.render();
  }

  function setTag(ev: Event) {
    ctx.activeTag = (ev.currentTarget as HTMLSelectElement).value || null;
    ctx.render();
  }

  function setDateFilter(key: QuadDateFilter) {
    ctx.quadDateFilter = key;
    ctx.quadCustomDate = "";
    ctx.render();
  }

  function setCustomDate(ev: Event) {
    const v = (ev.currentTarget as HTMLInputElement).value;
    ctx.quadCustomDate = v;
    ctx.quadDateFilter = v ? "custom" : "all";
    ctx.render();
  }

  // @tg: implements:: [[openspec:matrix-board#Resetting matrix filters]] {reviewed: "fp:a6e5ec8c3191"}
  function reset() {
    ctx.quadListFilter = "";
    ctx.quadDateFilter = "all";
    ctx.quadCustomDate = "";
    ctx.quadActionable = false;
    ctx.filters = [];
    ctx.render();
  }

  // @tg: implements:: [[openspec:matrix-board#Actionable filter in the matrix]] {reviewed: "fp:6315ee1e5d94"}
  function toggleActionable() {
    ctx.quadActionable = !ctx.quadActionable;
    ctx.render();
  }
</script>

<select class="sx-quad-filter-sel" value={data.listValue} onchange={setList}>
  <option value="">{tr("view.allLists")}</option>
  {#each data.lists as name (name)}<option value={name}>{name}</option>{/each}
</select>
{#if data.tags.length}
  <select class="sx-quad-filter-sel" value={ctx.activeTag || ""} onchange={setTag}>
    <option value="">{tr("view.allTags")}</option>
    {#each data.tags as tg (tg.tag)}<option value={tg.tag}>#{tg.tag} ({tg.count})</option>{/each}
  </select>
{/if}
<span class="sx-filter-sep"></span>
{#each dateOpts as o (o.key)}
  <button class="sx-filter-pill" class:is-active={ctx.quadDateFilter === o.key} onclick={() => setDateFilter(o.key)}>{o.label}</button>
{/each}
<button class="sx-filter-pill sx-actionable-pill" class:is-active={ctx.quadActionable} aria-pressed={ctx.quadActionable} onclick={toggleActionable}>{tr("view.actionable")}</button>
<span class="sx-filter-sep"></span>
<input
  class="sx-quad-date-input"
  class:is-active={ctx.quadDateFilter === "custom"}
  type="date"
  value={ctx.quadCustomDate}
  {@attach tooltip(tr("view.filterByDate"), { placement: "top" })}
  onchange={setCustomDate}
/>
{#if filtered}
  <button class="sx-filter-pill sx-filter-reset" onclick={reset}>{tr("view.reset")}</button>
  <span class="sx-quad-match-cnt">{tr("view.matchedTasks", { count: matched })}</span>
{/if}
