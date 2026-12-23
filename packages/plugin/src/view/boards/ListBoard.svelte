<script lang="ts">
  // "All" board in list layout: one collapsible section per list
  import { tr } from "../../i18n";
  import type { QxViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import AddRow from "../AddRow.svelte";
  import Empty from "../Empty.svelte";
  import ListSectionHead from "./ListSectionHead.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import { listBodyDrop, listDropTarget, orderedBody } from "../task/dragDrop";
  import { emptyState } from "../filters";
  import { listRows, noPinnedLists, visibleLists } from "./lists";

  // @tg: implements:: [[openspec:list-boards#List layout]] {reviewed: "fp:cb9857b6d5b0"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const sections = $derived.by(() => {
    void ctx.rev;
    const filtering =
      !!ctx.activeChoice() || ctx.searching || ctx.filters.length > 0 || (ctx.quickFilter !== "all" && ctx.quickFilter !== "favorites");
    return visibleLists(ctx)
      .map((l) => {
        const rows = listRows(ctx, l);
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length };
      })
      .filter((s) => !filtering || s.rows.length);
  });
  const empty = $derived.by(() => {
    void ctx.rev;
    return noPinnedLists(ctx);
  });

  /** Open task rows above each section, for the rows mounted before the first paint (`ctx.firstPaint`) */
  const rowsAbove = $derived.by(() => {
    let n = 0;
    return sections.map((s) => {
      const above = n;
      n += ctx.collapsedGroups.has(`all:${s.list.name}`) ? 0 : s.open;
      return above;
    });
  });

  reportBoardTasks(() => ctx, () => sections.flatMap((s) => s.rows));
</script>

<div class="qx-stream-wrap" data-scroll-key="all:list">
  {#if empty}
    <Empty text={tr("view.noPinnedLists")} icon="pin" />
  {:else if !sections.length && ctx.store.lists.length}
    <Empty {...emptyState(ctx, tr("common.noTasks"))} />
  {/if}
  {#each sections as s, i (s.list.name)}
    {@const l = s.list}
    {@const collapsed = ctx.collapsedGroups.has(`all:${l.name}`)}
    <div class="qx-list-section" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <ListSectionHead {ctx} list={l} rows={s.rows} open={s.open} groupKey="all:{l.name}" />
      {#if !collapsed}
        <div class="qx-list-sec-body" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}>
          {#snippet addRow()}<AddRow {ctx} cardKey="list:{l.name}" list={l.name} />{/snippet}
          <TaskGroup {ctx} rows={s.rows} colKey="all:{l.name}" inlineDropList={l.name} rowsAbove={rowsAbove[i]} addRow={ctx.batchMode ? undefined : addRow} />
        </div>
      {/if}
    </div>
  {/each}
  <OtherMatches {ctx} />
</div>
