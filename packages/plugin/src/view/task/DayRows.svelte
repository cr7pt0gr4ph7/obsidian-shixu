<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // The task rows of one day card in "My day", "My week" and "My month", with group headers while the header toggle "Groups" is on
  import type { Snippet } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
  import { groupRows } from "#obsidian-plugin/features/grouping/grouping";
  import TaskRow from "./TaskRow.svelte";

  // @tg: implements:: [[openspec:planning-boards#Group headers in a day card]] {reviewed: "fp:6f7634521f74"}
  let {
    ctx,
    rows,
    contextDate,
    dayIds,
    emptyText,
    addRow,
  }: {
    ctx: TaskHost;
    rows: TaskHit[];
    /** The day the rows are shown for; none for the "Shelved tasks" card */
    contextDate?: string;
    dayIds?: string[];
    emptyText: string;
    /** The "Add task" line, shown after the open tasks and above the completed ones; the card then shows no empty text */
    addRow?: Snippet;
  } = $props();

  const rules = $derived.by(() => {
    void ctx.rev;
    return ctx.groupingRules();
  });
  const items = $derived(groupRows(rows, rules, tr("view.otherGroup")));
  /** Where the completed rows start (the sort mode puts them last), with the group header right above the first of them */
  const split = $derived.by(() => {
    let i = items.findIndex((it) => it.kind === "row" && !isOpenStatus(it.row.task.status));
    if (i < 0) return items.length;
    while (i > 0 && items[i - 1].kind !== "row") i--;
    return i;
  });
</script>

{#snippet item(it: (typeof items)[number])}
  {#if it.kind === "row"}
    <TaskRow {ctx} list={it.row.list} task={it.row.task} {contextDate} {dayIds} />
  {:else}
    <div class="qx-task-group-head" class:is-other={it.other} role="heading" aria-level={4}>{it.header}</div>
  {/if}
{/snippet}

{#each items.slice(0, split) as it (it.kind === "row" ? it.row.task.id : it.key)}
  {@render item(it)}
{/each}
<!-- The "Add task" line is enough to show that the card has no tasks -->
{#if !items.length && !addRow && emptyText}
  <div class="qx-empty qx-empty-compact">{emptyText}</div>
{/if}
<!-- Outside the blocks above, so the field is not remounted (and keeps the focus) when a task is added -->
{@render addRow?.()}
{#each items.slice(split) as it (it.kind === "row" ? it.row.task.id : it.key)}
  {@render item(it)}
{/each}
