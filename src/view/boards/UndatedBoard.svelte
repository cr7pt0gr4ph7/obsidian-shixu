<script lang="ts">
  // Unscheduled board (inbox): tasks with neither a date nor a start date, grouped by list
  import { listColorClass, listColorVar, type TaskNode } from "../../store";
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import { icon, tooltip } from "../attach";
  import ColCount from "../ColCount.svelte";
  import Empty from "../Empty.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { groupRowIds } from "../task/group";
  import { listBodyDrop, listDropTarget, orderedBody } from "../task/dragDrop";
  import { openListMenu } from "../rail/menus";
  import { matchesQuery } from "../filters";
  import { isDeadlineOnly, isUnscheduled } from "../../store";

  // @tg: implements:: [[openspec:unscheduled-board#Unscheduled board]] {reviewed: "fp:b4c4c7840b6d"}
  // @tg: implements:: [[openspec:unscheduled-board#Dragging in Unscheduled]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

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
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) };
      })
      .filter((s) => s.rows.length);
  });

  /** Open task rows above each section, for the rows mounted before the first paint (`ctx.firstPaint`) */
  const rowsAbove = $derived.by(() => {
    let n = 0;
    return sections.map((s) => {
      const above = n;
      n += s.open;
      return above;
    });
  });

  reportBoardTasks(() => ctx, () => sections.flatMap((s) => s.rows));
</script>

<div class="sx-stream-wrap" data-scroll-key="undated:main">
  {#each sections as s, i (s.list.name)}
    {@const l = s.list}
    <div class="sx-list-section" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="sx-list-sec-head"
        oncontextmenu={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openListMenu(ctx, ev, l);
        }}
      >
        <SelectAll {ctx} ids={groupRowIds(ctx, s.rows, `undated:${l.name}`)} />
        <span class="sx-list-ic {listColorClass(s.color)}" style:--sx-c={listColorVar(s.color)} {@attach icon(s.icon)}></span>
        <span class="sx-col-name">{l.name}</span>
        <ColCount n={s.open} />
        <BatchChip {ctx} tasks={s.rows.map((r) => r.task)} />
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <span
          class="sx-col-more"
          {@attach tooltip(tr("view.moreOptions"))}
          onclick={(ev) => {
            ev.stopPropagation();
            openListMenu(ctx, ev, l);
          }}
          {@attach icon("ellipsis")}
        ></span>
      </div>
      <div class="sx-list-sec-body" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}>
        <TaskGroup {ctx} rows={s.rows} colKey="undated:{l.name}" inlineDropList={l.name} rowsAbove={rowsAbove[i]} />
      </div>
    </div>
  {:else}
    <Empty text={tr("view.noUnscheduledTasks")} />
  {/each}
  <OtherMatches {ctx} />
</div>
