<script lang="ts">
  // "All" board in kanban layout: a summary column, one column per list (drag the header to reorder) and a "New list" column
  import { tr } from "../../i18n";
  import { ListAppearanceModal } from "../modals/appearance";
  import { listColorClass, listColorVar } from "../../lists/appearance";
  import type { ListInfo, TaskNode } from "../../tasks/model";
  import type { QxViewContext } from "../context.svelte";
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
  import { columnDrag, listBodyDrop, listDropTarget, orderedBody, taskDropEnd } from "../task/dragDrop";
  import { openListMenu, promptNewList } from "../rail/menus";
  import { isTaskVisible, noPinnedLists, visibleLists } from "./lists";

  // @tg: implements:: [[openspec:list-boards#Kanban layout]] {reviewed: "fp:546a39645ec5"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const data = $derived.by(() => {
    void ctx.rev;
    const lists = visibleLists(ctx);
    const all: { list: ListInfo; task: TaskNode }[] = [];
    for (const l of lists) for (const t of l.tasks) if (isTaskVisible(ctx, t, l.name)) all.push({ list: l, task: t });
    const allRows = ctx.sortRows(all);
    return {
      empty: noPinnedLists(ctx),
      allRows,
      allOpen: allRows.filter((r) => r.task.status === " ").length,
      cols: lists.map((l) => {
        const rows = ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => isTaskVisible(ctx, r.task, l.name));
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) };
      }),
    };
  });

  reportBoardTasks(() => ctx, () => data.allRows);
</script>

{#if data.empty}
  <div class="qx-stream-wrap"><Empty text={tr("view.noPinnedLists")} icon="pin" /></div>
{:else}
  <div class="qx-col qx-col-all">
    <div class="qx-col-head">
      <SelectAll {ctx} ids={groupRowIds(ctx, data.allRows, "col:__all__")} />
      <span class="qx-col-head-ic" {@attach icon("layers")}></span>
      <span class="qx-col-name">{tr("common.all")}</span>
      <ColCount n={data.allOpen} />
      <BatchChip {ctx} tasks={data.allRows.map((r) => r.task)} />
    </div>
    <div class="qx-col-body" data-scroll-key="col:__all__"><TaskGroup {ctx} rows={data.allRows} colKey="col:__all__" inlineDropList={true} /></div>
  </div>

  {#each data.cols as c (c.list.name)}
    {@const l = c.list}
    {@const onMenu = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      openListMenu(ctx, ev, l);
    }}
    {@const onAdd = () => ctx.openContextAddModal({ defaultList: l.name })}
    <div class="qx-col" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="qx-col-head"
        oncontextmenu={onMenu}
        {@attach columnDrag(ctx, l.name)}
      >
        <SelectAll {ctx} ids={groupRowIds(ctx, c.rows, `col:${l.name}`)} />
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <span
          class="qx-list-ic {listColorClass(c.color)}" style:--qx-c={listColorVar(c.color)}
          onclick={(ev) => {
            ev.stopPropagation();
            new ListAppearanceModal(ctx.app, ctx.store, l.name).open();
          }}
          {@attach icon(c.icon)}
        ></span>
        <span class="qx-col-name">{l.name}</span>
        <ColCount n={c.open} />
        <BatchChip {ctx} tasks={c.rows.map((r) => r.task)} />
        <SectionAdd title={tr("common.newTaskIn", { name: l.name })} {onAdd} onMore={onMenu} />
      </div>
      <div class="qx-col-body" data-scroll-key="col:{l.name}" {@attach orderedBody(ctx, listBodyDrop(ctx, l.name))}><TaskGroup {ctx} rows={c.rows} colKey="col:{l.name}" inlineDropList={l.name} addRowBelow={!ctx.batchMode} /></div>
      <!-- Pinned below the scrolling tasks -->
      {#if !ctx.batchMode}<div class="qx-col-foot" {@attach taskDropEnd(ctx, l.name)}><AddRow {ctx} cardKey="list:{l.name}" list={l.name} /></div>{/if}
    </div>
  {/each}

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="qx-col qx-col-add" onclick={() => promptNewList(ctx)}>
    <span class="qx-add-ic" {@attach icon("plus")}></span>
    <span>{tr("common.newList")}</span>
  </div>
{/if}
