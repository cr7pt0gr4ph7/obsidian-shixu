<script lang="ts">
  // Board of a single list (opened from the sidebar)
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import MatchesElsewhere from "#obsidian-plugin/view/MatchesElsewhere.svelte";
  import AddRow from "#obsidian-plugin/view/AddRow.svelte";
  import TaskGroup from "#obsidian-plugin/view/task/TaskGroup.svelte";
  import { listBodyDrop, orderedBody } from "#obsidian-plugin/view/task/dragDrop";
  import { listRows } from "./lists";

  // @tg: implements:: [[openspec:list-boards#Single list]] {reviewed: "fp:52800adb8952"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const l = $derived.by(() => {
    void ctx.rev;
    return (ctx.activeListName && ctx.store.list(ctx.activeListName)) || ctx.store.lists[0] || null;
  });
  const rows = $derived.by(() => {
    void ctx.rev;
    return l ? listRows(ctx, l) : [];
  });

  $effect(() => {
    if (l && ctx.activeListName !== l.name) ctx.activeListName = l.name;
  });

  reportBoardTasks(() => ctx, () => rows);
</script>

{#if l}
  <div class="qx-stream-wrap" data-scroll-key="single:{l.name}">
    <div class="qx-list-section" data-list={l.name}>
      <div class="qx-list-sec-body" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}>
        {#snippet addRow()}<AddRow {ctx} cardKey="list:{l.name}" list={l.name} />{/snippet}
        <TaskGroup {ctx} {rows} colKey="single:{l.name}" inlineDropList={l.name} addRow={ctx.batchMode ? undefined : addRow} />
      </div>
    </div>
    <MatchesElsewhere {ctx} />
  </div>
{/if}
