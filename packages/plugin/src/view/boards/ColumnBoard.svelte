<script lang="ts">
  // "All" or the shown list grouped by status type: columns in the Board layout, collapsible sections (`stacked`) in the
  // List layout. A drop on a group gives the task the group's status; "Done" lists completed and failed tasks newest
  // first, 20 at a time
  import { tr } from "@quiet-tasks/i18n";
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import { chevron, icon } from "@quiet-tasks/ui-controls/attach";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import TaskGroup from "#obsidian-plugin/view/task/TaskGroup.svelte";
  import TaskRow from "#obsidian-plugin/view/task/TaskRow.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { DONE_PAGE } from "#obsidian-plugin/view/task/group";
  import { orderedBody } from "#obsidian-plugin/view/task/dragDrop";
  import { emptyState } from "#obsidian-plugin/view/filters";
  import { isTaskVisible, noPinnedLists, visibleLists } from "./lists";
  import { doneColumnRows, statusColKey, statusColumnRowIds, statusColumns, type ValueColumn } from "./columns";
  import { toggleIn } from "@quiet-tasks/utilities/collections";

  // @tg: implements:: [[openspec:list-boards#Grouping choice]]
  // @tg: implements:: [[openspec:list-boards#Status groups]]
  // @tg: implements:: [[openspec:list-boards#Single list]]
  let {
    ctx,
    stacked = false,
  }: {
    ctx: QxViewContext;
    /** The List layout: the groups are sections below each other, not columns */
    stacked?: boolean;
  } = $props();

  const data = $derived.by(() => {
    void ctx.rev;
    const single = ctx.shownList();
    const lists = single ? [single] : visibleLists(ctx);
    const rows: TaskHit[] = [];
    for (const l of lists) for (const t of l.tasks) if (isTaskVisible(ctx, t, l.name)) rows.push({ list: l, task: t });
    const sorted = ctx.sortRows(rows);
    return {
      list: single?.name ?? null,
      empty: !single && noPinnedLists(ctx),
      rows: sorted,
      cols: statusColumns(ctx, sorted),
    };
  });

  const colKey = (c: ValueColumn) => statusColKey(stacked, data.list, c.key);
  const isCollapsed = (c: ValueColumn) => stacked && ctx.collapsedGroups.has(colKey(c));

  /** The rows the group of `c` shows, for its header */
  const rowIds = (c: ValueColumn) => statusColumnRowIds(ctx, c, colKey(c));

  function openMenu(ev: MouseEvent, c: ValueColumn) {
    openCardMenu(ctx, ev, { onAdd: () => add(c), rowIds: rowIds(c) });
  }

  function add(c: ValueColumn) {
    ctx.openContextAddModal({ defaultList: data.list, ...c.preset });
  }

  reportBoardTasks(() => ctx, () => data.rows);
</script>

{#if data.empty}
  <div class="qx-stream-wrap"><Empty text={tr("view.noPinnedLists")} icon="pin" /></div>
{:else}
  {#snippet head(c: ValueColumn, done: boolean)}
    <SelectAll {ctx} ids={rowIds(c)} />
    {#if stacked}<span class="qx-agenda-chev" {@attach chevron(!isCollapsed(c))}></span>{/if}
    <span class="qx-col-head-ic" {@attach icon(c.icon)}></span>
    <span class="qx-col-name">{c.label}</span>
    <!-- "Done" counts what it holds, the other groups their open tasks -->
    <ColCount n={done ? c.rows.length : c.rows.filter((r) => isOpenStatus(r.task.status)).length} />
    <BatchChip {ctx} tasks={c.rows.map((r) => r.task)} />
    <SectionAdd title={tr("view.newTaskInColumn", { name: c.label })} onAdd={() => add(c)} onMore={(ev) => openMenu(ev, c)} />
  {/snippet}
  {#snippet body(c: ValueColumn, done: boolean, cls: string)}
    {#if done}
      {@const page = doneColumnRows(ctx, c, colKey(c))}
      <div class={cls} data-scroll-key={colKey(c)}>
        {#each page.shown as r (r.task.id)}
          <TaskRow {ctx} list={r.list} task={r.task} />
        {:else}
          <Empty {...emptyState(ctx, tr("common.noTasks"))} />
        {/each}
        {#if page.more > 0}
          <button class="qx-load-more-btn" onclick={() => ctx.donePageLimits.set(colKey(c), (ctx.donePageLimits.get(colKey(c)) || DONE_PAGE) + DONE_PAGE)}>
            {tr("view.loadMoreLeft", { remain: page.more })}
          </button>
        {/if}
      </div>
    {:else}
      <div class={cls} data-scroll-key={colKey(c)} {@attach orderedBody(ctx, c.rowDrop)}>
        <TaskGroup {ctx} rows={c.rows} colKey={colKey(c)} inlineDropList={c.rowDrop} />
      </div>
    {/if}
  {/snippet}
  {#if stacked}
    <div class="qx-stream-wrap" data-scroll-key="status-list:{data.list ?? "__all__"}">
      {#each data.cols as c (c.key)}
        {@const done = c.key === "done"}
        <div class="qx-list-section qx-value-col" data-column={c.key} {@attach c.drop}>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="qx-list-sec-head" onclick={() => toggleIn(ctx.collapsedGroups, colKey(c))} oncontextmenu={(ev) => openMenu(ev, c)} {@attach batchHead(ctx, () => rowIds(c))}>{@render head(c, done)}</div>
          {#if !isCollapsed(c)}{@render body(c, done, "qx-list-sec-body")}{/if}
        </div>
      {/each}
    </div>
  {:else}
    {#each data.cols as c (c.key)}
      {@const done = c.key === "done"}
      <div class="qx-col qx-value-col" data-column={c.key} {@attach c.drop}>
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="qx-col-head" oncontextmenu={(ev) => openMenu(ev, c)} {@attach batchHead(ctx, () => rowIds(c))}>{@render head(c, done)}</div>
        {@render body(c, done, "qx-col-body")}
      </div>
    {/each}
  {/if}
{/if}
