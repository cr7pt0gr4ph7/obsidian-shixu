<script lang="ts">
  // The "Shelved tasks" card below the day cards of "My day" and "My week": shown while any task is shelved
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import ColCount from "../ColCount.svelte";
  import DayRows from "../task/DayRows.svelte";
  import { matchesQuery } from "../filters";
  import { shelvedRows } from "./days";

  // @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const shelf = $derived.by(() => {
    void ctx.rev;
    const hideDone = ctx.hideDone();
    const all = shelvedRows(ctx);
    if (!all.length) return null;
    const shown = all.filter((r) => matchesQuery(ctx, r.task));
    return {
      open: shown.filter((r) => r.task.status === " ").length,
      rows: ctx.sortRows(shown.filter((r) => !hideDone || r.task.status === " ")),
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
  <div class="sx-day-card sx-shelf-card">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="sx-day-card-head is-clickable" onclick={toggle}>
      <span class="sx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
      <span class="sx-day-card-title">{tr("view.shelvedTasks")}</span>
      <ColCount n={shelf.open} />
    </div>
    {#if !collapsed}
      <div class="sx-day-card-body">
        <DayRows {ctx} rows={shelf.rows} emptyText={tr("common.noTasks")} />
      </div>
    {/if}
  </div>
{/if}
