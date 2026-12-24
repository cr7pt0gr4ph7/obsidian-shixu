<script lang="ts">
  // The circle of a task in "Schedule" and the timeline: a click completes or reopens it
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { isPopping, toggleFromCircle } from "./checkPop";

  let { ctx, id, status, color }: { ctx: QxViewContext; id: string; status: string; color: string } = $props();

  function toggle(ev: MouseEvent) {
    ev.stopPropagation();
    void toggleFromCircle(ctx, id);
  }
</script>

<button
  class="qx-circle {listColorClass(color)}"
  class:is-popping={isPopping(id)}
  style:--qx-c={listColorVar(color)}
  aria-label={status === " " ? tr("common.complete") : tr("common.reopen")}
  onclick={toggle}>{status === "x" || isPopping(id) ? "✓" : status === "-" ? "✕" : ""}</button>
