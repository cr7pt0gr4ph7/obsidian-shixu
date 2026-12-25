<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // The task rows of one day card in "My day", "My week" and "My month", with group headers while the header toggle "Groups" is on
  import type { Snippet } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
  import { groupRows } from "@quiet-tasks/task-views/grouping";
  import { doneAreas, doneAreaTitle } from "@quiet-tasks/task-views/today";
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
  /** The completed rows in their areas, while they need headings; otherwise the rows go on after the open ones as they are */
  // @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]]
  const areas = $derived.by(() => {
    const done = contextDate ? doneAreas(rows, contextDate) : null;
    return done?.titled ? done.areas.map((a) => ({ area: a.area, items: groupRows(a.rows, rules, tr("view.otherGroup")) })) : [];
  });
  const items = $derived(groupRows(areas.length ? rows.filter((r) => isOpenStatus(r.task.status)) : rows, rules, tr("view.otherGroup")));
  /** Where the completed rows start (the sort mode puts them last), with the group header right above the first of them */
  const split = $derived.by(() => {
    let i = items.findIndex((it) => it.kind === "row" && !isOpenStatus(it.row.task.status));
    if (i < 0) return items.length;
    while (i > 0 && items[i - 1].kind !== "row") i--;
    return i;
  });
</script>

{#snippet item(it: (typeof items)[number], level = 4)}
  {#if it.kind === "row"}
    <TaskRow {ctx} list={it.row.list} task={it.row.task} {contextDate} {dayIds} />
  {:else}
    <div class="qx-task-group-head" class:is-other={it.other} role="heading" aria-level={level}>{it.header}</div>
  {/if}
{/snippet}

{#each items.slice(0, split) as it (it.kind === "row" ? it.row.task.id : it.key)}
  {@render item(it)}
{/each}
<!-- The "Add task" line is enough to show that the card has no tasks -->
{#if !items.length && !areas.length && !addRow && emptyText}
  <div class="qx-empty qx-empty-compact">{emptyText}</div>
{/if}
<!-- Outside the blocks above, so the field is not remounted (and keeps the focus) when a task is added -->
{@render addRow?.()}
{#each items.slice(split) as it (it.kind === "row" ? it.row.task.id : it.key)}
  {@render item(it)}
{/each}
{#each areas as a (a.area)}
  <div class="qx-done-area-head" role="heading" aria-level={4}>{doneAreaTitle(a.area)}</div>
  {#each a.items as it (it.kind === "row" ? it.row.task.id : it.key)}
    {@render item(it, 5)}
  {/each}
{/each}
