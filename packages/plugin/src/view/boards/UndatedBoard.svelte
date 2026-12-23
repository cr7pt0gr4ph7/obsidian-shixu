<script lang="ts">
  // Unscheduled board (inbox): tasks with neither a date nor a start date, grouped by list
  import { tr } from "../../i18n";
  import type { QxViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import Empty from "../Empty.svelte";
  import ListSectionHead from "./ListSectionHead.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import { listBodyDrop, listDropTarget, orderedBody } from "../task/dragDrop";
  import { emptyState, matchesQuery } from "../filters";
  import { isDeadlineOnly, isUnscheduled } from "../../tasks/dates";
  import type { TaskNode } from "../../tasks/model";

  // @tg: implements:: [[openspec:unscheduled-board#Unscheduled board]] {reviewed: "fp:b4c4c7840b6d"}
  // @tg: implements:: [[openspec:unscheduled-board#Dragging in Unscheduled]] {reviewed: "fp:59ce43072bc9"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const sections = $derived.by(() => {
    void ctx.rev;
    const hideDone = !ctx.searchShowsClosed && ctx.hideDone();
    // "Show deadline-only tasks" adds the tasks with only a deadline (the sidebar count never does)
    const withDeadlineOnly = ctx.store.getSettings().showDeadlineOnly === true;
    const shown = (t: TaskNode) => isUnscheduled(t) || (withDeadlineOnly && isDeadlineOnly(t));
    return ctx.store.lists
      .map((l) => {
        const rows = ctx.sortRows(
          l.tasks.filter((t) => shown(t) && (!hideDone || t.status === " ") && matchesQuery(ctx, t, l.name)).map((task) => ({ list: l, task }))
        );
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length };
      })
      .filter((s) => s.rows.length);
  });

  /** Open task rows above each section, for the rows mounted before the first paint (`ctx.firstPaint`) */
  const rowsAbove = $derived.by(() => {
    let n = 0;
    return sections.map((s) => {
      const above = n;
      n += ctx.collapsedGroups.has(`undated:${s.list.name}`) ? 0 : s.open;
      return above;
    });
  });

  reportBoardTasks(() => ctx, () => sections.flatMap((s) => s.rows));
</script>

<div class="qx-stream-wrap" data-scroll-key="undated:main">
  {#each sections as s, i (s.list.name)}
    {@const l = s.list}
    {@const collapsed = ctx.collapsedGroups.has(`undated:${l.name}`)}
    <div class="qx-list-section" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <ListSectionHead {ctx} list={l} rows={s.rows} open={s.open} groupKey="undated:{l.name}" />
      {#if !collapsed}
        <div class="qx-list-sec-body" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}>
          <TaskGroup {ctx} rows={s.rows} colKey="undated:{l.name}" inlineDropList={l.name} rowsAbove={rowsAbove[i]} />
        </div>
      {/if}
    </div>
  {:else}
    <Empty {...emptyState(ctx, tr("view.noUnscheduledTasks"))} />
  {/each}
  <OtherMatches {ctx} />
</div>
