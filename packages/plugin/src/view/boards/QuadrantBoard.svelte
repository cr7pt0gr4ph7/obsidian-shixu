<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // Matrix board: tasks in the four important/urgent quadrants (a single quadrant can be enlarged to full screen)
  import { today } from "@quiet-tasks/utilities/dates";
  import { tr } from "@quiet-tasks/i18n";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import type { TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import { pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
  import TaskRow from "#obsidian-plugin/view/task/TaskRow.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { emptyState, matchesQuery } from "#obsidian-plugin/view/filters";
  import { quadDateMatches } from "./quadrant";
  import { quadrantDrop } from "#obsidian-plugin/view/task/dragDrop";

  // @tg: implements:: [[openspec:matrix-board#Quadrants]] {reviewed: "fp:f0a0002da807"}
  // @tg: implements:: [[openspec:list-boards#Matrix layout]]
  // @tg: implements:: [[openspec:matrix-board#Zooming a quadrant]] {reviewed: "fp:f0a0002da807"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const QUADS: { title: string; idx: string; cls: string; test: (t: TaskNode) => boolean; imp: boolean; urg: boolean }[] = [
    { title: tr("common.importantUrgent"), idx: "Ⅰ", cls: "q1", imp: true, urg: true, test: (t) => t.important && t.urgent },
    { title: tr("view.importantNotUrgent"), idx: "Ⅱ", cls: "q2", imp: true, urg: false, test: (t) => t.important && !t.urgent },
    { title: tr("view.urgentNotImportant"), idx: "Ⅲ", cls: "q3", imp: false, urg: true, test: (t) => !t.important && t.urgent },
    { title: tr("view.neitherImportantNorUrgent"), idx: "Ⅳ", cls: "q4", imp: false, urg: false, test: (t) => !t.important && !t.urgent },
  ];

  const quads = $derived.by(() => {
    void ctx.rev;
    const hideDone = !ctx.searchShowsClosed && ctx.hideDone();
    const onlyList = ctx.matrixList();
    return QUADS.filter((q) => !ctx.expandedQuad || ctx.expandedQuad === q.cls).map((q) => {
      const rows: TaskHit[] = [];
      for (const l of ctx.store.lists) {
        if (onlyList && l.name !== onlyList) continue;
        for (const t of l.tasks) {
          if ((!hideDone || isOpenStatus(t.status)) && q.test(t) && quadDateMatches(ctx, t) && matchesQuery(ctx, t, l.name)) rows.push({ list: l, task: t });
        }
      }
      const sorted = ctx.sortRows(rows);
      return { q, rows: sorted, open: sorted.filter((r) => isOpenStatus(r.task.status)).length };
    });
  });

  // @tg: implements:: [[openspec:matrix-board#New task in a quadrant]] {reviewed: "fp:dc1a30353efc"}
  function add(q: (typeof QUADS)[number]) {
    const dateStr = ctx.quadDateFilter === "today" ? today() : ctx.quadDateFilter === "custom" ? ctx.quadCustomDate : undefined;
    ctx.openContextAddModal({ dateStr, important: q.imp, urgent: q.urg, defaultList: ctx.matrixList() || null });
  }

  reportBoardTasks(() => ctx, () => quads.flatMap((q) => q.rows));
</script>

<div class="qx-quad-grid" class:is-zoomed={!!ctx.expandedQuad}>
  {#each quads as { q, rows, open } (q.cls)}
    {@const quadIdx = QUADS.indexOf(q)}
    {@const rowIds = rows.map((r) => r.task.id)}
    {@const onMenu = (ev: MouseEvent) => openCardMenu(ctx, ev, { onAdd: () => add(q), onPaste: () => void pasteFromClipboard(ctx, { card: { quad: quadIdx } }), rowIds })}
    <div class="qx-quad-card {q.cls}" data-quad={quadIdx} {@attach quadrantDrop(ctx, q)}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="qx-quad-head" oncontextmenu={onMenu} {@attach batchHead(ctx, () => rowIds)}>
        {#if ctx.batchMode}
          <SelectAll {ctx} ids={rowIds} showEmpty />
        {:else}
          <span class="qx-quad-idx">{q.idx}</span>
        {/if}
        <span class="qx-quad-title" {@attach tooltip(q.title)}>{q.title}</span>
        <ColCount n={open} />
        <BatchChip {ctx} tasks={rows.map((r) => r.task)} />
        <SectionAdd title={tr("view.newTaskInQuadrant", { title: q.title })} onAdd={() => add(q)} onMore={onMenu} />
        <IconButton
          class="qx-icon-btn qx-quad-zoom"
          icon={ctx.expandedQuad ? "minimize-2" : "maximize-2"}
          tip={ctx.expandedQuad ? withShortcut(tr("view.backTo2x2"), "Esc") : tr("view.focusThisQuadrant")}
          onclick={() => (ctx.expandedQuad = ctx.expandedQuad === q.cls ? null : q.cls)}
        />
      </div>
      <div class="qx-quad-body" data-scroll-key="quad:{q.cls}">
        {#each rows as r (r.task.id)}
          <TaskRow {ctx} list={r.list} task={r.task} />
        {:else}
          <Empty {...emptyState(ctx, tr("common.noTasks"))} />
        {/each}
      </div>
    </div>
  {/each}
</div>
