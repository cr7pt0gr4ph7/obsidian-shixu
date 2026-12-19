<script lang="ts">
  // Board of a single list (opened from the sidebar)
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import AddRow from "../AddRow.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import { listRows } from "./lists";

  // @tg: implements:: [[openspec:list-boards#Single list]] {reviewed: "fp:000b5ba394da"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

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
  <div class="sx-stream-wrap" data-scroll-key="single:{l.name}">
    <div class="sx-list-section" data-list={l.name}>
      <div class="sx-list-sec-body">
        <TaskGroup {ctx} {rows} colKey="single:{l.name}" inlineDropList={l.name}>
          {#snippet addRow()}
            {#if !ctx.batchMode}<AddRow {ctx} cardKey="list:{l.name}" list={l.name} />{/if}
          {/snippet}
        </TaskGroup>
      </div>
    </div>
    <OtherMatches {ctx} />
  </div>
{/if}
