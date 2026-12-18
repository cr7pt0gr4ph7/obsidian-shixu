<script lang="ts">
  // Task group: the task rows of a column, with collapsible completed tasks
  import { tr } from "../../i18n";
  import type { ListInfo, TaskNode } from "../../store";
  import { FIRST_PAINT_ROWS, type ShixuViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import Empty from "../Empty.svelte";
  import { groupRows } from "../../grouping";
  import { taskDropEnd } from "./dragDrop";
  import TaskRow from "./TaskRow.svelte";

  // @tg: implements:: [[openspec:list-boards#Completed tasks in a group]] {reviewed: "fp:93b31d1ee57b"}
  let {
    ctx,
    rows,
    colKey,
    inlineDropList,
    rowsAbove = 0,
  }: {
    ctx: ShixuViewContext;
    rows: { list: ListInfo; task: TaskNode }[];
    /** Key for the expanded state of the completed tasks and their page size */
    colKey: string;
    /** List whose tasks can be reordered by dragging within the group */
    inlineDropList?: string;
    /** Task rows shown above this group on a board that stacks groups (for `ctx.firstPaint`) */
    rowsAbove?: number;
  } = $props();

  const openRows = $derived(rows.filter((r) => r.task.status === " "));
  const doneRows = $derived(rows.filter((r) => r.task.status !== " "));
  /** Open rows mounted while the board's first frame is painted, the rest follow right after it (completed rows are paged anyway) */
  const budget = $derived(ctx.firstPaint ? Math.max(0, FIRST_PAINT_ROWS - rowsAbove) : Infinity);
  const shownOpen = $derived(budget < openRows.length ? openRows.slice(0, budget) : openRows);
  const expanded = $derived(!!ctx.query || ctx.expandedDoneCols.has(colKey));
  const limit = $derived(ctx.donePageLimits.get(colKey) || 20);
  const sortedDone = $derived(
    [...doneRows].sort((a, b) => (b.task.completedAt || b.task.due || "").localeCompare(a.task.completedAt || a.task.due || ""))
  );

  // Group headers (header toggle "Groups"): inserted between the rows, without changing their order
  const rules = $derived.by(() => {
    void ctx.rev;
    return ctx.groupingRules();
  });
  const openItems = $derived(groupRows(shownOpen, rules, tr("view.otherGroup")));
  const doneItems = $derived(groupRows(sortedDone.slice(0, limit), rules, tr("view.otherGroup")));

  // @tg: implements:: [[openspec:list-boards#Expanding the completed group]] {reviewed: "fp:93b31d1ee57b"}
  function toggleDone() {
    if (ctx.expandedDoneCols.has(colKey)) ctx.expandedDoneCols.delete(colKey);
    else ctx.expandedDoneCols.add(colKey);
  }
</script>

{#snippet groupHead(header: string, other: boolean)}
  <div class="sx-task-group-head" class:is-other={other} role="heading" aria-level={4}>{header}</div>
{/snippet}

{#if !openRows.length && !doneRows.length}
  <Empty text={tr("common.noTasks")} />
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
{/if}
