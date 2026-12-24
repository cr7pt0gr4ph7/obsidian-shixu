<script lang="ts">
  // Batch mode: "N tasks selected" chip in a card header or a task row, counting the selected tasks among `tasks` and
  // their subtasks at any depth
  import { tr } from "#obsidian-plugin/i18n";
  import type { TaskNode } from "#obsidian-plugin/tasks/model";
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";

  // @tg: implements:: [[openspec:task-rows#Selection count chips]] {reviewed: "fp:633bc8aa96ec"}
  let { ctx, tasks }: { ctx: TaskHost; tasks: readonly TaskNode[] } = $props();

  const n = $derived.by(() => {
    void ctx.rev;
    if (!ctx.isBatchMode()) return 0;
    let count = 0;
    const walk = (t: TaskNode) => {
      if (ctx.inBatch(t.id)) count++;
      t.children.forEach(walk);
    };
    tasks.forEach(walk);
    return count;
  });
</script>

{#if n > 0}<span class="qx-batch-chip">{tr("view.tasksSelected", { count: n })}</span>{/if}
