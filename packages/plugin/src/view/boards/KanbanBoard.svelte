<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // "All" board in kanban layout: a summary column, one column per list (drag the header to reorder) and a "New list" column
  import { tr } from "@quiet-tasks/i18n";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { ListInfo, TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import AddRow from "#obsidian-plugin/view/AddRow.svelte";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import TaskGroup from "#obsidian-plugin/view/task/TaskGroup.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { groupRowIds } from "#obsidian-plugin/view/task/group";
  import { columnDrag, listBodyDrop, listDropTarget, orderedBody, taskDropEnd } from "#obsidian-plugin/view/task/dragDrop";
  import { openListDialog, openListMenu, promptNewList } from "#obsidian-plugin/view/rail/menus";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import { isTaskVisible, noPinnedLists, visibleLists } from "./lists";

  // @tg: implements:: [[openspec:list-boards#Kanban layout]] {reviewed: "fp:546a39645ec5"}
  // @tg: implements:: [[openspec:list-boards#Grouping choice]]
  let {
    ctx,
    list = null,
  }: {
    ctx: QxViewContext;
    /** The shown list, in its Board layout grouped by list: its column alone, without "All" and "New list" */
    list?: ListInfo | null;
  } = $props();

  const data = $derived.by(() => {
    void ctx.rev;
    const lists = list ? [list] : visibleLists(ctx);
    const all: TaskHit[] = [];
    for (const l of lists) for (const t of l.tasks) if (isTaskVisible(ctx, t, l.name)) all.push({ list: l, task: t });
    const allRows = ctx.sortRows(all);
    return {
      empty: !list && noPinnedLists(ctx),
      allRows,
      allOpen: allRows.filter((r) => isOpenStatus(r.task.status)).length,
      cols: lists.map((l) => {
        const rows = ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => isTaskVisible(ctx, r.task, l.name));
        return { list: l, rows, open: rows.filter((r) => isOpenStatus(r.task.status)).length, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) };
      }),
    };
  });


  reportBoardTasks(() => ctx, () => data.allRows);
</script>

{#if data.empty}
  <div class="qx-stream-wrap"><Empty text={tr("view.noPinnedLists")} icon="pin" /></div>
{:else}
  {#if !list}
  {@const allIds = groupRowIds(ctx, data.allRows, "col:__all__")}
  {@const onAllMenu = (ev: MouseEvent) => openCardMenu(ctx, ev, { rowIds: allIds })}
  <div class="qx-col qx-col-all">
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="qx-col-head" oncontextmenu={onAllMenu} {@attach batchHead(ctx, () => allIds)}>
      <SelectAll {ctx} ids={allIds} />
      <span class="qx-col-head-ic" {@attach icon("layers")}></span>
      <span class="qx-col-name">{tr("common.all")}</span>
      <ColCount n={data.allOpen} />
      <BatchChip {ctx} tasks={data.allRows.map((r) => r.task)} />
      <SectionAdd onMore={onAllMenu} />
    </div>
    <div class="qx-col-body" data-scroll-key="col:__all__"><TaskGroup {ctx} rows={data.allRows} colKey="col:__all__" inlineDropList={true} /></div>
  </div>{/if}

  {#each data.cols as c (c.list.name)}
    {@const l = c.list}
    {@const rowIds = groupRowIds(ctx, c.rows, `col:${l.name}`)}
    {@const onMenu = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      openListMenu(ctx, ev, l, rowIds);
    }}
    {@const onAdd = () => ctx.openContextAddModal({ defaultList: l.name })}
    <div class="qx-col" data-list={l.name} {@attach listDropTarget(ctx, l.name)}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="qx-col-head"
        oncontextmenu={onMenu}
        {@attach list ? undefined : columnDrag(ctx, l.name)}
        {@attach batchHead(ctx, () => rowIds)}
      >
        <SelectAll {ctx} ids={rowIds} />
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <span
          class="qx-list-ic {listColorClass(c.color)}" style:--qx-c={listColorVar(c.color)}
          onclick={(ev) => {
            ev.stopPropagation();
            openListDialog(ctx, l.name);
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

  {#if !list}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-col qx-col-add" onclick={() => promptNewList(ctx)}>
      <span class="qx-add-ic" {@attach icon("plus")}></span>
      <span>{tr("common.newList")}</span>
    </div>
  {/if}
{/if}
