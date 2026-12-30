<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // The "Shelved tasks" card below the day cards of "My day" and "My week": shown while any task is shelved
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { chevron } from "@quiet-tasks/ui-controls/attach";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import DayRows from "#obsidian-plugin/view/task/DayRows.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { shelfDrop } from "#obsidian-plugin/view/task/dragDrop";
  import { matchesQuery } from "#obsidian-plugin/view/filters";
  import { shelvedRows, visibleShelvedRows } from "./days";
  import { toggleIn } from "@quiet-tasks/utilities/collections";

  // @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const shelf = $derived.by(() => {
    void ctx.rev;
    const all = shelvedRows(ctx);
    if (!all.length) return null;
    const shown = all.filter((r) => matchesQuery(ctx, r.task, r.list.name));
    return {
      open: shown.filter((r) => isOpenStatus(r.task.status)).length,
      rows: ctx.sortRows(visibleShelvedRows(ctx, all)),
    };
  });
  // One collapsed state for both boards
  const collapsed = $derived(ctx.collapsedGroups.has("day:shelf"));

  const rowIds = $derived(shelf?.rows.map((r) => r.task.id) ?? []);
  // The timeline has no batch mode, so its shelf has no "Select all", neither in a menu nor by a click on the header
  const onMenu = $derived(ctx.planBoard() ? undefined : (ev: MouseEvent) => openCardMenu(ctx, ev, { rowIds }));

  function toggle() {
    toggleIn(ctx.collapsedGroups, "day:shelf");
  }
</script>

{#if shelf}
  <div class="qx-day-card qx-shelf-card" {@attach shelfDrop(ctx)}>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-day-card-head is-clickable" onclick={toggle} oncontextmenu={onMenu} {@attach ctx.planBoard() ? undefined : batchHead(ctx, () => rowIds)}>
      <SelectAll {ctx} ids={rowIds} />
      <span class="qx-agenda-chev" {@attach chevron(!collapsed)}></span>
      <span class="qx-day-card-title">{tr("view.shelvedTasks")}</span>
      <ColCount n={shelf.open} />
      <BatchChip {ctx} tasks={shelf.rows.map((r) => r.task)} />
      <SectionAdd onMore={onMenu} />
    </div>
    {#if !collapsed}
      <div class="qx-day-card-body">
        <DayRows {ctx} rows={shelf.rows} emptyText={tr("common.noTasks")} />
      </div>
    {/if}
  </div>
{/if}
