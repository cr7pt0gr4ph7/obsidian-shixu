<script lang="ts">
  // "All" board in kanban layout: a summary column, one column per list (drag the header to reorder) and a "New list" column
  import { tr } from "../../i18n";
  import { ListAppearanceModal } from "../modals/appearance";
  import { listColorClass, listColorVar, type ListInfo, type TaskNode } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import { icon } from "../attach";
  import AddRow from "../AddRow.svelte";
  import ColCount from "../ColCount.svelte";
  import Empty from "../Empty.svelte";
  import SectionAdd from "../SectionAdd.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { groupRowIds } from "../task/group";
  import { columnDrag, listBodyDrop, listDropTarget, orderedBody } from "../task/dragDrop";
  import { openListMenu, promptNewList } from "../rail/menus";
  import { isTaskVisible, noPinnedLists, visibleLists } from "./lists";

  // @tg: implements:: [[openspec:list-boards#Kanban layout]] {reviewed: "fp:546a39645ec5"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const data = $derived.by(() => {
    void ctx.rev;
    const lists = visibleLists(ctx);
    const all: { list: ListInfo; task: TaskNode }[] = [];
    for (const l of lists) for (const t of l.tasks) if (isTaskVisible(ctx, t, l.name, false)) all.push({ list: l, task: t });
    const allRows = ctx.sortRows(all);
    return {
      empty: noPinnedLists(ctx),
      allRows,
      allOpen: allRows.filter((r) => r.task.status === " ").length,
      cols: lists.map((l) => {
        const rows = ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => isTaskVisible(ctx, r.task, l.name, false));
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) };
      }),
    };
  });

  reportBoardTasks(() => ctx, () => data.allRows);
</script>

{#if data.empty}
  <div class="sx-stream-wrap"><Empty text={tr("view.noPinnedLists")} icon="pin" /></div>
{:else}
  <div class="sx-col sx-col-all">
    <div class="sx-col-head">
      <SelectAll {ctx} ids={groupRowIds(ctx, data.allRows, "col:__all__")} />
      <span class="sx-col-head-ic" {@attach icon("layers")}></span>
      <span class="sx-col-name">{tr("common.all")}</span>
      <ColCount n={data.allOpen} />
      <BatchChip {ctx} tasks={data.allRows.map((r) => r.task)} />
    </div>
    <div class="sx-col-body" data-scroll-key="col:__all__"><TaskGroup {ctx} rows={data.allRows} colKey="col:__all__" /></div>
  </div>

  {#each data.cols as c (c.list.name)}
    {@const l = c.list}
    {@const onAdd = () => ctx.openContextAddModal({ defaultList: l.name })}
    <div class="sx-col" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="sx-col-head"
        oncontextmenu={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openListMenu(ctx, ev, l);
        }}
        {@attach columnDrag(ctx, l.name)}
      >
        <SelectAll {ctx} ids={groupRowIds(ctx, c.rows, `col:${l.name}`)} />
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <span
          class="sx-list-ic {listColorClass(c.color)}" style:--sx-c={listColorVar(c.color)}
          onclick={(ev) => {
            ev.stopPropagation();
            new ListAppearanceModal(ctx.app, ctx.store, l.name).open();
          }}
          {@attach icon(c.icon)}
        ></span>
        <span class="sx-col-name">{l.name}</span>
        <ColCount n={c.open} />
        <BatchChip {ctx} tasks={c.rows.map((r) => r.task)} />
        <SectionAdd title={tr("common.newTaskIn", { name: l.name })} {onAdd} />
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <span
          class="sx-col-more"
          onclick={(ev) => {
            ev.stopPropagation();
            openListMenu(ctx, ev, l);
          }}
          {@attach icon("ellipsis")}
        ></span>
      </div>
      <div class="sx-col-body" data-scroll-key="col:{l.name}" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}><TaskGroup {ctx} rows={c.rows} colKey="col:{l.name}" inlineDropList={l.name} addRowBelow={!ctx.batchMode} /></div>
      <!-- Pinned below the scrolling tasks -->
      {#if !ctx.batchMode}<div class="sx-col-foot"><AddRow {ctx} cardKey="list:{l.name}" list={l.name} /></div>{/if}
    </div>
  {/each}

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sx-col sx-col-add" onclick={() => promptNewList(ctx)}>
    <span class="sx-add-ic" {@attach icon("plus")}></span>
    <span>{tr("common.newList")}</span>
  </div>
{/if}
