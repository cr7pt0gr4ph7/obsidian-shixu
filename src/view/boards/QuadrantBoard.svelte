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
  import TaskRow from "../task/TaskRow.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import { matchesQuery } from "../filters";
  import { quadDateMatches } from "./quadrant";

  // @tg: implements:: [[openspec:matrix-board#Quadrants]] {reviewed: "fp:dc1a30353efc"}
  // @tg: implements:: [[openspec:matrix-board#Zooming a quadrant]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const QUADS: { title: string; idx: string; cls: string; test: (t: TaskNode) => boolean; imp: boolean; urg: boolean }[] = [
    { title: tr("common.importantUrgent"), idx: "Ⅰ", cls: "q1", imp: true, urg: true, test: (t) => t.important && t.urgent },
    { title: tr("view.importantNotUrgent"), idx: "Ⅱ", cls: "q2", imp: true, urg: false, test: (t) => t.important && !t.urgent },
    { title: tr("view.urgentNotImportant"), idx: "Ⅲ", cls: "q3", imp: false, urg: true, test: (t) => !t.important && t.urgent },
    { title: tr("view.neitherImportantNorUrgent"), idx: "Ⅳ", cls: "q4", imp: false, urg: false, test: (t) => !t.important && !t.urgent },
  ];

  const quads = $derived.by(() => {
    void ctx.rev;
    const hideDone = !ctx.query && ctx.hideDone();
    return QUADS.filter((q) => !ctx.expandedQuad || ctx.expandedQuad === q.cls).map((q) => {
      const rows: { list: ListInfo; task: TaskNode }[] = [];
      for (const l of ctx.store.lists) {
        if (ctx.quadListFilter && l.name !== ctx.quadListFilter) continue;
        for (const t of l.tasks) {
          if ((!hideDone || t.status === " ") && q.test(t) && quadDateMatches(ctx, t) && matchesQuery(ctx, t, l.name, false)) rows.push({ list: l, task: t });
        }
      }
      const sorted = ctx.sortRows(rows);
      return { q, rows: sorted, open: sorted.filter((r) => r.task.status === " ").length };
    });
  });

  let dragOver = $state<string | null>(null);

  function ondragover(ev: DragEvent, cls: string) {
    if (ev.dataTransfer?.types.includes("text/shixu-task")) {
      ev.preventDefault();
      dragOver = cls;
    }
  }

  function ondragleave(ev: DragEvent) {
    if (!(ev.currentTarget as HTMLElement).contains(ev.relatedTarget as Node)) dragOver = null;
  }

  // @tg: implements:: [[openspec:matrix-board#Changing priority by drag and drop]] {reviewed: "fp:dc1a30353efc"}
  async function ondrop(ev: DragEvent, q: (typeof QUADS)[number]) {
    dragOver = null;
    const taskId = ev.dataTransfer?.getData("text/shixu-task");
    if (taskId) {
      ev.preventDefault();
      await ctx.store.update(taskId, { important: q.imp, urgent: q.urg });
      new Notice(tr("view.movedToQuadrant", { title: q.title }));
    }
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
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="sx-quad-card {q.cls}"
      class:is-drag-over={dragOver === q.cls}
      ondragover={(ev) => ondragover(ev, q.cls)}
      {ondragleave}
      ondrop={(ev) => ondrop(ev, q)}
    >
      <div class="sx-quad-head" oncontextmenu={(ev) => openSectionMenu(ev, () => add(q))}>
        {#if ctx.batchMode}
          <SelectAll {ctx} ids={rows.map((r) => r.task.id)} showEmpty />
        {:else}
          <span class="sx-quad-idx">{q.idx}</span>
        {/if}
        <span class="sx-quad-title" {@attach tooltip(q.title)}>{q.title}</span>
        <ColCount n={open} />
        <SectionAdd title={tr("view.newTaskInQuadrant", { title: q.title })} onAdd={() => add(q)} />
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
          <Empty text={tr("common.noTasks")} />
        {/each}
      </div>
    </div>
  {/each}
</div>
