<script lang="ts">
  // Matrix board: tasks in the four important/urgent quadrants (a single quadrant can be enlarged to full screen)
  import { Notice } from "obsidian";
  import { today } from "../../parser/dates";
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import type { ListInfo, TaskNode } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import { icon, tooltip } from "../attach";
  import ColCount from "../ColCount.svelte";
  import Empty from "../Empty.svelte";
  import SectionAdd from "../SectionAdd.svelte";
  import { openSectionMenu } from "../widgets";
  import { pasteFromClipboard } from "../task/clipboard";
  import TaskRow from "../task/TaskRow.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { emptyState, matchesQuery } from "../filters";
  import { quadDateMatches } from "./quadrant";
  import { taskDropZone } from "../task/dragDrop";
  import { runBatchOn } from "../task/batchSelect";

  // @tg: implements:: [[openspec:matrix-board#Quadrants]] {reviewed: "fp:f0a0002da807"}
  // @tg: implements:: [[openspec:matrix-board#Zooming a quadrant]] {reviewed: "fp:f0a0002da807"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const QUADS: { title: string; idx: string; cls: string; test: (t: TaskNode) => boolean; imp: boolean; urg: boolean }[] = [
    { title: tr("common.importantUrgent"), idx: "Ⅰ", cls: "q1", imp: true, urg: true, test: (t) => t.important && t.urgent },
    { title: tr("view.importantNotUrgent"), idx: "Ⅱ", cls: "q2", imp: true, urg: false, test: (t) => t.important && !t.urgent },
    { title: tr("view.urgentNotImportant"), idx: "Ⅲ", cls: "q3", imp: false, urg: true, test: (t) => !t.important && t.urgent },
    { title: tr("view.neitherImportantNorUrgent"), idx: "Ⅳ", cls: "q4", imp: false, urg: false, test: (t) => !t.important && !t.urgent },
  ];

  const quads = $derived.by(() => {
    void ctx.rev;
    const hideDone = !ctx.searchShowsClosed && ctx.hideDone();
    const onlyList = ctx.quadListFilter && ctx.store.list(ctx.quadListFilter) ? ctx.quadListFilter : "";
    return QUADS.filter((q) => !ctx.expandedQuad || ctx.expandedQuad === q.cls).map((q) => {
      const rows: { list: ListInfo; task: TaskNode }[] = [];
      for (const l of ctx.store.lists) {
        if (onlyList && l.name !== onlyList) continue;
        for (const t of l.tasks) {
          if ((!hideDone || t.status === " ") && q.test(t) && quadDateMatches(ctx, t) && matchesQuery(ctx, t, l.name, false)) rows.push({ list: l, task: t });
        }
      }
      const sorted = ctx.sortRows(rows);
      return { q, rows: sorted, open: sorted.filter((r) => r.task.status === " ").length };
    });
  });

  // @tg: implements:: [[openspec:matrix-board#Changing priority by drag and drop]] {reviewed: "fp:dc1a30353efc"}
  async function ondrop(taskId: string, group: string[] | null, q: (typeof QUADS)[number]) {
    if (group) {
      await runBatchOn(ctx, group, (ids) => ctx.store.batchUpdate(ids, { important: q.imp, urgent: q.urg }), (n) => tr("view.movedTasksToQuadrant", { count: n, title: q.title }), { keepBatch: true });
      return;
    }
    const t = ctx.store.find(taskId)?.task;
    if (t && q.test(t)) return;
    await ctx.store.update(taskId, { important: q.imp, urgent: q.urg });
    new Notice(tr("view.movedToQuadrant", { title: q.title }));
  }

  // @tg: implements:: [[openspec:matrix-board#New task in a quadrant]] {reviewed: "fp:dc1a30353efc"}
  function add(q: (typeof QUADS)[number]) {
    const dateStr = ctx.quadDateFilter === "today" ? today() : ctx.quadDateFilter === "custom" ? ctx.quadCustomDate : undefined;
    ctx.openContextAddModal({ dateStr, important: q.imp, urgent: q.urg, defaultList: ctx.quadListFilter || null });
  }

  reportBoardTasks(() => ctx, () => quads.flatMap((q) => q.rows));
</script>

<div class="sx-quad-grid" class:is-zoomed={!!ctx.expandedQuad}>
  {#each quads as { q, rows, open } (q.cls)}
    {@const quadIdx = QUADS.indexOf(q)}
    {@const onMenu = (ev: MouseEvent) => openSectionMenu(ev, () => add(q), undefined, () => void pasteFromClipboard(ctx, { card: { quad: quadIdx } }))}
    <div class="sx-quad-card {q.cls}" data-quad={quadIdx} {@attach taskDropZone(ctx, (taskId, group) => void ondrop(taskId, group, q))}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="sx-quad-head" oncontextmenu={onMenu}>
        {#if ctx.batchMode}
          <SelectAll {ctx} ids={rows.map((r) => r.task.id)} showEmpty />
        {:else}
          <span class="sx-quad-idx">{q.idx}</span>
        {/if}
        <span class="sx-quad-title" {@attach tooltip(q.title)}>{q.title}</span>
        <ColCount n={open} />
        <BatchChip {ctx} tasks={rows.map((r) => r.task)} />
        <SectionAdd title={tr("view.newTaskInQuadrant", { title: q.title })} onAdd={() => add(q)} onMore={onMenu} />
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button
          class="sx-icon-btn sx-quad-zoom"
          {@attach tooltip(ctx.expandedQuad ? withShortcut(tr("view.backTo2x2"), "Esc") : tr("view.focusThisQuadrant"))}
          onclick={() => (ctx.expandedQuad = ctx.expandedQuad === q.cls ? null : q.cls)}
          {@attach icon(ctx.expandedQuad ? "minimize-2" : "maximize-2")}
        ></button>
      </div>
      <div class="sx-quad-body" data-scroll-key="quad:{q.cls}">
        {#each rows as r (r.task.id)}
          <TaskRow {ctx} list={r.list} task={r.task} />
        {:else}
          <Empty {...emptyState(ctx, tr("common.noTasks"))} />
        {/each}
      </div>
    </div>
  {/each}
</div>
