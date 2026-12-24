<script lang="ts">
  // The collapsible sections of "All" (list layout) and "Unscheduled": one per list, with its tasks
  import type { ListInfo } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import AddRow from "#obsidian-plugin/view/AddRow.svelte";
  import ListSectionHead from "./ListSectionHead.svelte";
  import TaskGroup from "#obsidian-plugin/view/task/TaskGroup.svelte";
  import type { GroupRow } from "#obsidian-plugin/view/task/group";
  import { listBodyDrop, listDropTarget, orderedBody } from "#obsidian-plugin/view/task/dragDrop";

  let {
    ctx,
    sections,
    board,
    addRows = false,
  }: {
    ctx: QxViewContext;
    /** The lists with the rows to show; `open`: number of open tasks */
    sections: { list: ListInfo; rows: GroupRow[]; open: number }[];
    /** Tells the sections of the two boards apart among the collapsed ones (`ctx.collapsedGroups`) */
    board: "all" | "undated";
    /** Whether the sections end with an "Add task" line */
    addRows?: boolean;
  } = $props();

  const isCollapsed = (l: ListInfo) => ctx.collapsedGroups.has(`${board}:${l.name}`);

  /** Open task rows above each section, for the rows mounted before the first paint (`ctx.firstPaint`) */
  const rowsAbove = $derived.by(() => {
    let n = 0;
    return sections.map((s) => {
      const above = n;
      n += isCollapsed(s.list) ? 0 : s.open;
      return above;
    });
  });

  reportBoardTasks(() => ctx, () => sections.flatMap((s) => s.rows));
</script>

{#each sections as s, i (s.list.name)}
  {@const l = s.list}
  <div class="qx-list-section" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
    <ListSectionHead {ctx} list={l} rows={s.rows} open={s.open} groupKey="{board}:{l.name}" />
    {#if !isCollapsed(l)}
      <div class="qx-list-sec-body" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}>
        {#snippet addRow()}<AddRow {ctx} cardKey="list:{l.name}" list={l.name} />{/snippet}
        <TaskGroup {ctx} rows={s.rows} colKey="{board}:{l.name}" inlineDropList={l.name} rowsAbove={rowsAbove[i]} addRow={addRows && !ctx.batchMode ? addRow : undefined} />
      </div>
    {/if}
  </div>
{/each}
