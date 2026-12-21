<script lang="ts">
  // Batch mode: "N tasks selected" chip in a card header or a task row, counting the selected tasks among `tasks` and
  // their subtasks at any depth
  import { tr } from "../../i18n";
  import type { TaskNode } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { selectedInTrees } from "./batchSelect";

  // @tg: implements:: [[openspec:task-rows#Selection count chips]]
  let { ctx, tasks }: { ctx: ShixuViewContext; tasks: readonly TaskNode[] } = $props();

  const n = $derived.by(() => {
    void ctx.rev;
    return ctx.batchMode ? selectedInTrees(ctx, tasks) : 0;
  });
</script>

{#if n > 0}<span class="sx-batch-chip">{tr("view.tasksSelected", { count: n })}</span>{/if}
