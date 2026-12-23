<script lang="ts">
  // The "Shelved tasks" card below the day cards of "My day" and "My week": shown while any task is shelved
  import { tr } from "../../i18n";
  import type { QxViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import ColCount from "../ColCount.svelte";
  import DayRows from "../task/DayRows.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { shelfDrop } from "../task/dragDrop";
  import { matchesQuery } from "../filters";
  import { shelvedRows, visibleShelvedRows } from "./days";

  // @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const shelf = $derived.by(() => {
    void ctx.rev;
    const all = shelvedRows(ctx);
    if (!all.length) return null;
    const shown = all.filter((r) => matchesQuery(ctx, r.task, r.list.name));
    return {
      open: shown.filter((r) => r.task.status === " ").length,
      rows: ctx.sortRows(visibleShelvedRows(ctx, all)),
    };
  });
  // One collapsed state for both boards
  const collapsed = $derived(ctx.collapsedGroups.has("day:shelf"));

  function toggle() {
    if (collapsed) ctx.collapsedGroups.delete("day:shelf");
    else ctx.collapsedGroups.add("day:shelf");
  }
</script>

{#if shelf}
  <div class="qx-day-card qx-shelf-card" {@attach shelfDrop(ctx)}>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-day-card-head is-clickable" onclick={toggle}>
      <SelectAll {ctx} ids={shelf.rows.map((r) => r.task.id)} />
      <span class="qx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
      <span class="qx-day-card-title">{tr("view.shelvedTasks")}</span>
      <ColCount n={shelf.open} />
      <BatchChip {ctx} tasks={shelf.rows.map((r) => r.task)} />
    </div>
    {#if !collapsed}
      <div class="qx-day-card-body">
        <DayRows {ctx} rows={shelf.rows} emptyText={tr("common.noTasks")} />
      </div>
    {/if}
  </div>
{/if}
