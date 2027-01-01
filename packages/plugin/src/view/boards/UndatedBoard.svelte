<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // Unscheduled board (inbox): tasks with neither a date nor a start date, grouped by list
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import MatchesElsewhere from "#obsidian-plugin/view/MatchesElsewhere.svelte";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import ListSections from "./ListSections.svelte";
  import { emptyState, matchesQuery } from "#obsidian-plugin/view/filters";
  import { isDeadlineOnly, isUnscheduled } from "@quiet-tasks/task-parser/taskDates";
  import type { TaskNode } from "@quiet-tasks/task-parser/model";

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
          l.tasks.filter((t) => shown(t) && (!hideDone || isOpenStatus(t.status)) && matchesQuery(ctx, t, l.name)).map((task) => ({ list: l, task }))
        );
        return { list: l, rows, open: rows.filter((r) => isOpenStatus(r.task.status)).length };
      })
      .filter((s) => s.rows.length);
  });
</script>

<div class="qx-stream-wrap" data-scroll-key="undated:main">
  <ListSections {ctx} {sections} board="undated" />
  {#if !sections.length}
    <Empty {...emptyState(ctx, tr("view.noUnscheduledTasks"))} />
  {/if}
  <MatchesElsewhere {ctx} />
</div>
