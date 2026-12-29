<script lang="ts">
  /**
   * A task that the board doesn't show, above the "Add task" line it was added with, while its subtasks are entered
   * (`ctx.newTasks`). It goes once none of its "Add subtask" fields is open or holds a draft; a press inside the row
   * (its menu, its title) keeps it until the next one outside.
   */
  import type { TaskNode } from "@quiet-tasks/task-parser/model";
  import type { TaskHost } from "./host.svelte";
  import TaskRow from "./task/TaskRow.svelte";

  // @tg: implements:: [[openspec:inline-add-row#New task the board does not show]]
  let { ctx, id }: { ctx: TaskHost; id: string } = $props();

  let el: HTMLElement;
  /** The last press was inside the row */
  let held = false;

  const hit = $derived.by(() => {
    void ctx.rev;
    return ctx.store.find(id);
  });
  /** Subtasks are being entered, on any level */
  const adding = $derived.by(() => {
    void ctx.rev;
    const inside = (t: TaskNode): boolean =>
      !!ctx.addRowKey?.startsWith(`sub:${t.id}:`) || ctx.addRowDrafts.has(`sub:${t.id}`) || t.children.some(inside);
    return !!hit && inside(hit.task);
  });

  // The changes wait until the effects are done, as they update the DOM themselves
  $effect(() => {
    void ctx.rev;
    if (!hit || ctx.boardShows(id)) window.setTimeout(() => ctx.releaseNewTask(id, el));
  });
  $effect(() => {
    if (!adding && !held) window.setTimeout(() => !adding && ctx.finishNewTask(id));
  });

  // The card goes, e.g. because it is collapsed or the layout changes
  $effect(() => () => void window.setTimeout(() => ctx.finishNewTask(id)));

  $effect(() => {
    const doc = el.ownerDocument;
    const onPress = (ev: MouseEvent) => {
      held = el.contains(ev.target as Node);
      if (!held && !adding) ctx.finishNewTask(id);
    };
    // Escape and Ctrl/Cmd+Enter in the field end it, although the field was clicked before
    const onKey = (ev: KeyboardEvent) => {
      if (adding) held = false;
      else if (!el.contains(ev.target as Node)) ctx.finishNewTask(id);
    };
    doc.addEventListener("mousedown", onPress, true);
    doc.addEventListener("keydown", onKey, true);
    return () => {
      doc.removeEventListener("mousedown", onPress, true);
      doc.removeEventListener("keydown", onKey, true);
    };
  });
</script>

<div class="qx-new-task" bind:this={el}>
  {#if hit}<TaskRow {ctx} list={hit.list} task={hit.task} />{/if}
</div>
