<script lang="ts">
  // The circle of a task in "Schedule" and the timeline, with the symbol of its status: a click completes or reopens it
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { isPopping, toggleFromCircle } from "./checkPop";
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  import { statusMark } from "./statusMenu";

  let { ctx, id, status, color, carried = false }: { ctx: QxViewContext; id: string; status: string; color: string; carried?: boolean } = $props();

  function toggle(ev: MouseEvent) {
    ev.stopPropagation();
    void toggleFromCircle(ctx, id);
  }
</script>

<button
  class="qx-circle {listColorClass(color)}"
  class:is-popping={isPopping(id)}
  style:--qx-c={listColorVar(color)}
  aria-label={isOpenStatus(status) ? tr("common.complete") : tr("common.reopen")}
  {@attach statusMark(status, isPopping(id), carried)}
  onclick={toggle}></button>
