<script lang="ts">
  // The circle of a task in "Schedule" and the timeline, with the symbol of its status: a click completes or reopens it
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { tr } from "@quiet-tasks/i18n";
  import type { DoneArea } from "@quiet-tasks/task-views/today";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { description } from "@quiet-tasks/ui-controls/attach";
  import { isPopping, toggleFromCircle } from "./checkPop";
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  import { statusMark } from "./statusMenu";

  let {
    ctx,
    id,
    status,
    color,
    area = null,
    hint = null,
  }: {
    ctx: QxViewContext;
    id: string;
    status: string;
    color: string;
    /** The area of the shown day a closed task is in */
    area?: DoneArea | null;
    /** The tooltip of a closed task (see `doneIconHint`), in place of the name of the action */
    hint?: string | null;
  } = $props();

  const action = $derived(isOpenStatus(status) ? tr("common.complete") : tr("common.reopen"));

  function toggle(ev: MouseEvent) {
    ev.stopPropagation();
    void toggleFromCircle(ctx, id);
  }
</script>

<button
  class="qx-circle {listColorClass(color)}"
  class:is-popping={isPopping(id)}
  style:--qx-c={listColorVar(color)}
  aria-label={hint ?? action}
  {@attach description(hint && action)}
  {@attach statusMark(status, isPopping(id), area)}
  onclick={toggle}></button>
