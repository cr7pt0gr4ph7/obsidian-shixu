<script lang="ts">
  // Task group: the task rows of a column, with collapsible completed tasks
  import type { Snippet } from "svelte";
  import { tr } from "../../i18n";
  import type { ListInfo, TaskNode } from "../../store";
  import { FIRST_PAINT_ROWS, type ShixuViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import Empty from "../Empty.svelte";
  import { groupRows } from "../../grouping";
  import { emptyState } from "../filters";
  import { taskDropEnd } from "./dragDrop";
  import { visibleGroupRows } from "./group";
  import TaskRow from "./TaskRow.svelte";

  // @tg: implements:: [[openspec:list-boards#Completed tasks in a group]] {reviewed: "fp:e1d08691568f"}
  let {
    ctx,
    rows,
    colKey,
    inlineDropList,
    rowsAbove = 0,
    addRow,
    addRowBelow = false,
  }: {
    ctx: ShixuViewContext;
    rows: { list: ListInfo; task: TaskNode }[];
    /** Key for the expanded state of the completed tasks and their page size */
    colKey: string;
    /** List whose tasks can be reordered by dragging within the group */
    inlineDropList?: string;
    /** Task rows shown above this group on a board that stacks groups (for `ctx.firstPaint`) */
    rowsAbove?: number;
    /** The "Add task" line, shown after the open tasks and above the completed ones */
    addRow?: Snippet;
    /** The card shows the "Add task" line below the group (pinned in a kanban column) */
    addRowBelow?: boolean;
  } = $props();

  const { openRows, doneRows, expanded, limit, sortedDone, shownDone } = $derived(visibleGroupRows(ctx, rows, colKey));
  /** Open rows mounted while the board's first frame is painted, the rest follow right after it (completed rows are paged anyway) */
  const budget = $derived(ctx.firstPaint ? Math.max(0, FIRST_PAINT_ROWS - rowsAbove) : Infinity);
  const shownOpen = $derived(budget < openRows.length ? openRows.slice(0, budget) : openRows);

  // Group headers (header toggle "Groups"): inserted between the rows, without changing their order
  const rules = $derived.by(() => {
    void ctx.rev;
    return ctx.groupingRules();
  });
  const openItems = $derived(groupRows(shownOpen, rules, tr("view.otherGroup")));
  const doneItems = $derived(groupRows(shownDone, rules, tr("view.otherGroup")));

  // @tg: implements:: [[openspec:list-boards#Expanding the completed group]] {reviewed: "fp:3376dbac9908"}
  function toggleDone() {
    if (ctx.expandedDoneCols.has(colKey)) ctx.expandedDoneCols.delete(colKey);
    else ctx.expandedDoneCols.add(colKey);
  }
</script>

{#snippet groupHead(header: string, other: boolean)}
  <div class="sx-task-group-head" class:is-other={other} role="heading" aria-level={4}>{header}</div>
{/snippet}

{#if !openRows.length && !doneRows.length}
  <!-- The "Add task" line is enough to show that the card has no tasks -->
  {#if !addRow && !addRowBelow}<Empty {...emptyState(ctx, tr("common.noTasks"))} />{/if}
{:else}
  {#each openItems as it (it.kind === "row" ? it.row.task.id : it.key)}
    {#if it.kind === "row"}
      <TaskRow {ctx} list={it.row.list} task={it.row.task} {inlineDropList} />
    {:else}
      {@render groupHead(it.header, it.other)}
    {/if}
  {/each}
  {#if inlineDropList && openRows.length}
    <div class="sx-task-drop-end" {@attach taskDropEnd(ctx, inlineDropList)}></div>
  {/if}
{/if}
<!-- Outside the blocks above, so the field is not remounted (and keeps the focus) when the first task is added -->
{@render addRow?.()}
{#if doneRows.length}
  <div class="sx-done-group">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="sx-done-head" onclick={toggleDone}>
      <span class="sx-done-chev" {@attach icon(expanded ? "chevron-down" : "chevron-right")}></span>
      <span>{tr("view.completedCount", { n: doneRows.length })}</span>
    </div>
    {#if expanded}
      {#each doneItems as it (it.kind === "row" ? it.row.task.id : it.key)}
        {#if it.kind === "row"}
          <TaskRow {ctx} list={it.row.list} task={it.row.task} />
        {:else}
          {@render groupHead(it.header, it.other)}
        {/if}
      {/each}
      {#if sortedDone.length > limit}
        <button class="sx-load-more-btn" onclick={() => ctx.donePageLimits.set(colKey, limit + 30)}>
          {tr("view.loadMoreLeft", { remain: sortedDone.length - limit })}
        </button>
      {/if}
    {/if}
  </div>
{/if}
