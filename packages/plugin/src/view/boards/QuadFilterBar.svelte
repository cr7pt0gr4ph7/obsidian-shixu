<script lang="ts">
  import { sameTag } from "@quiet-tasks/task-parser/text/tags";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // Matrix filter bar: by list, tag, date range, whether a date is set, or a specific day
  import { tr } from "@quiet-tasks/i18n";
  import { matchesQuery, type QuadDateFilter } from "#obsidian-plugin/view/filters";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { quadDateMatches } from "./quadrant";

  // @tg: implements:: [[openspec:matrix-board#Matrix filters]] {reviewed: "fp:a6e5ec8c3191"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const dateOpts: { key: QuadDateFilter; label: string }[] = [
    { key: "all", label: tr("common.all") },
    { key: "today", label: tr("common.today") },
    { key: "overdue", label: tr("view.overdue") },
    { key: "week", label: tr("common.thisWeek") },
    { key: "month", label: tr("common.thisMonth") },
    { key: "postponed", label: tr("common.postponed") },
    { key: "dated", label: tr("view.dated") },
    { key: "undated", label: tr("common.noDate") },
  ];

  const data = $derived.by(() => {
    void ctx.rev;
    return {
      lists: ctx.store.lists.map((l) => l.name),
      tags: ctx.allTags(),
      listValue: ctx.matrixList(),
      // The Matrix layout of a list shows that list only, without a list filter
      fixedList: ctx.section === "single-list",
    };
  });
  const filtered = $derived((ctx.section !== "single-list" && !!ctx.quadListFilter) || ctx.quadDateFilter !== "all" || ctx.quadActionable || ctx.filters.length > 0);
  // Number of tasks matching the filters, shown while any filter is active
  const matched = $derived.by(() => {
    void ctx.rev;
    if (!filtered) return 0;
    const hideDone = !ctx.searchShowsClosed && ctx.hideDone();
    let n = 0;
    for (const l of ctx.store.lists) {
      if (data.listValue && l.name !== data.listValue) continue;
      for (const t of l.tasks) if ((!hideDone || isOpenStatus(t.status)) && quadDateMatches(ctx, t) && matchesQuery(ctx, t, l.name)) n++;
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

{#if !data.fixedList}
  <select class="qx-quad-filter-sel" value={data.listValue} onchange={setList}>
    <option value="">{tr("view.allLists")}</option>
    {#each data.lists as name (name)}<option value={name}>{name}</option>{/each}
  </select>
{/if}
{#if data.tags.length}
  <select class="qx-quad-filter-sel" value={data.tags.find((t) => sameTag(t.tag, ctx.activeTag ?? ""))?.tag ?? ""} onchange={setTag}>
    <option value="">{tr("view.allTags")}</option>
    {#each data.tags as tg (tg.tag)}<option value={tg.tag}>#{tg.tag} ({tg.count})</option>{/each}
  </select>
{/if}
<span class="qx-filter-sep"></span>
{#each dateOpts as o (o.key)}
  <button class="qx-filter-pill" class:is-active={ctx.quadDateFilter === o.key} onclick={() => setDateFilter(o.key)}>{o.label}</button>
{/each}
<button class="qx-filter-pill qx-actionable-pill" class:is-active={ctx.quadActionable} aria-pressed={ctx.quadActionable} onclick={toggleActionable}>{tr("view.actionable")}</button>
<span class="qx-filter-sep"></span>
<input
  class="qx-quad-date-input"
  class:is-active={ctx.quadDateFilter === "custom"}
  type="date"
  value={ctx.quadCustomDate}
  {@attach tooltip(tr("view.filterByDate"), { placement: "top" })}
  onchange={setCustomDate}
/>
{#if filtered}
  <button class="qx-filter-pill qx-filter-reset" onclick={reset}>{tr("view.reset")}</button>
  <span class="qx-quad-match-cnt">{tr("view.matchedTasks", { count: matched })}</span>
{/if}
