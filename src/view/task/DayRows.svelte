<script lang="ts">
  // The task rows of one day card in "My day", "My week" and "My month", with group headers while the header toggle "Groups" is on
  import { tr } from "../../i18n";
  import type { ListInfo, TaskNode } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { groupRows } from "../../grouping";
  import TaskRow from "./TaskRow.svelte";

  // @tg: implements:: [[openspec:planning-boards#Group headers in a day card]]
  let {
    ctx,
    rows,
    contextDate,
    dayIds,
    emptyText,
    subtaskDrop = false,
  }: {
    ctx: ShixuViewContext;
    rows: { list: ListInfo; task: TaskNode }[];
    /** The day the rows are shown for; none for the "Shelved tasks" card */
    contextDate?: string;
    dayIds?: string[];
    emptyText: string;
    /** Dragged subtasks can be dropped on the rows and their subtasks */
    subtaskDrop?: boolean;
  } = $props();

  const rules = $derived.by(() => {
    void ctx.rev;
    return ctx.groupingRules();
  });
  const items = $derived(groupRows(rows, rules, tr("view.otherGroup")));
</script>

{#each items as it (it.kind === "row" ? it.row.task.id : it.key)}
  {#if it.kind === "row"}
    <TaskRow {ctx} list={it.row.list} task={it.row.task} {contextDate} {dayIds} {subtaskDrop} />
  {:else}
    <div class="sx-task-group-head" class:is-other={it.other} role="heading" aria-level={4}>{it.header}</div>
  {/if}
{:else}
  <div class="sx-empty sx-empty-compact">{emptyText}</div>
{/each}
