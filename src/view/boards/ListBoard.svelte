<script lang="ts">
  // "All" board in list layout: one collapsible section per list
  import { listColorClass, listColorVar } from "../../store";
  import { tr } from "../../i18n";
  import { ListAppearanceModal } from "../modals/appearance";
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import { icon } from "../attach";
  import AddRow from "../AddRow.svelte";
  import ColCount from "../ColCount.svelte";
  import Empty from "../Empty.svelte";
  import SectionAdd from "../SectionAdd.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { groupRowIds } from "../task/group";
  import { listBodyDrop, listDropTarget, orderedBody } from "../task/dragDrop";
  import { openListMenu } from "../rail/menus";
  import { emptyState } from "../filters";
  import { listRows, noPinnedLists, visibleLists } from "./lists";

  // @tg: implements:: [[openspec:list-boards#List layout]] {reviewed: "fp:cb9857b6d5b0"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const sections = $derived.by(() => {
    void ctx.rev;
    const filtering =
      !!ctx.activeChoice() || ctx.searching || ctx.filters.length > 0 || (ctx.quickFilter !== "all" && ctx.quickFilter !== "favorites");
    return visibleLists(ctx)
      .map((l) => {
        const rows = listRows(ctx, l);
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) };
      })
      .filter((s) => !filtering || s.rows.length);
  });
  const empty = $derived.by(() => {
    void ctx.rev;
    return noPinnedLists(ctx);
  });

  function toggle(name: string) {
    const key = `all:${name}`;
    if (ctx.collapsedGroups.has(key)) ctx.collapsedGroups.delete(key);
    else ctx.collapsedGroups.add(key);
  }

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

<div class="sx-stream-wrap" data-scroll-key="all:list">
  {#if empty}
    <Empty text={tr("view.noPinnedLists")} icon="pin" />
  {:else if !sections.length && ctx.store.lists.length}
    <Empty {...emptyState(ctx, tr("common.noTasks"))} />
  {/if}
  {#each sections as s, i (s.list.name)}
    {@const l = s.list}
    {@const collapsed = ctx.collapsedGroups.has(`all:${l.name}`)}
    <div class="sx-list-section" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div
        class="sx-list-sec-head"
        onclick={() => toggle(l.name)}
        oncontextmenu={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openListMenu(ctx, ev, l);
        }}
      >
        <SelectAll {ctx} ids={groupRowIds(ctx, s.rows, `all:${l.name}`)} />
        <span class="sx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
        <span
          class="sx-list-ic {listColorClass(s.color)}" style:--sx-c={listColorVar(s.color)}
          onclick={(ev) => {
            ev.stopPropagation();
            new ListAppearanceModal(ctx.app, ctx.store, l.name).open();
          }}
          {@attach icon(s.icon)}
        ></span>
        <span class="sx-col-name">{l.name}</span>
        <ColCount n={s.open} />
        <BatchChip {ctx} tasks={s.rows.map((r) => r.task)} />
        <SectionAdd title={tr("common.newTaskIn", { name: l.name })} onAdd={() => ctx.openContextAddModal({ defaultList: l.name })} />
        <span
          class="sx-col-more"
          onclick={(ev) => {
            ev.stopPropagation();
            openListMenu(ctx, ev, l);
          }}
          {@attach icon("ellipsis")}
        ></span>
      </div>
      {#if !collapsed}
        <div class="sx-list-sec-body" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}>
          {#snippet addRow()}<AddRow {ctx} cardKey="list:{l.name}" list={l.name} />{/snippet}
          <TaskGroup {ctx} rows={s.rows} colKey="all:{l.name}" inlineDropList={l.name} rowsAbove={rowsAbove[i]} addRow={ctx.batchMode ? undefined : addRow} />
        </div>
      {/if}
    </div>
  {/each}
  <OtherMatches {ctx} />
</div>
