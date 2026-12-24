<script lang="ts">
  // Focus controls in the drawer's "Time" row: "Start focus" for an open task; while the shown task is the
  // focused one, its running time with "Pause" or "Resume" and "Stop"
  import { tr } from "@quiet-tasks/i18n";
  import { withShortcut } from "#obsidian-plugin/view/shortcuts";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import type { TaskNode } from "@quiet-tasks/task-parser/model";
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";

  // @tg: implements:: [[openspec:task-detail#Focus controls in the drawer]]
  let { ctx, task, open }: { ctx: TaskHost; task: TaskNode; open: boolean } = $props();

  const focused = $derived.by(() => {
    void ctx.focusRev;
    return !!ctx.focus && ctx.focus.taskId === task.id;
  });
  const shown = $derived.by(() => {
    void ctx.focusNow;
    void ctx.focusRev;
    return focused ? ctx.focus!.display() : null;
  });
</script>

{#if ctx.focus}
  <div class="qx-detail-row qx-detail-focus">
    {#if shown && shown.phase === "focus"}
      <span class="qx-detail-focus-clock" class:is-paused={shown.paused}>{shown.clock}</span>
      <button
        class="qx-btn qx-btn-xs qx-focus-pause"
        data-focus-key="focus-pause"
        {@attach tooltip(withShortcut(shown.paused ? tr("focus.resume") : tr("focus.pause"), "F"))}
        onclick={() => ctx.focus?.togglePause()}
        ><span class="qx-btn-ic" {@attach icon(shown.paused ? "play" : "pause")}></span><span>{shown.paused ? tr("focus.resume") : tr("focus.pause")}</span></button
      >
      <button class="qx-btn qx-btn-xs qx-focus-stop" data-focus-key="focus-stop" onclick={() => void ctx.focus?.stop()}
        ><span class="qx-btn-ic" {@attach icon("square")}></span><span>{tr("focus.stop")}</span></button
      >
    {:else if shown && shown.phase === "away"}
      <button class="qx-btn qx-btn-xs qx-focus-away" data-focus-key="focus-away" onclick={() => ctx.showFocusAway()}>{tr("focus.awayShort")}</button>
    {:else if open}
      <button
        class="qx-btn qx-btn-xs qx-focus-start"
        data-focus-key="focus-start"
        {@attach tooltip(withShortcut(tr("focus.startFocus"), "F"))}
        onclick={() => void ctx.focus?.start(task.id)}
        ><span class="qx-btn-ic" {@attach icon("timer")}></span><span>{tr("focus.startFocus")}</span></button
      >
    {/if}
  </div>
{/if}
