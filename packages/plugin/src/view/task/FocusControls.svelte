<script lang="ts">
  // Focus controls in the drawer's "Time" row: "Start focus" for an open task; while the shown task is the
  // focused one, its running time with "Pause" or "Resume" and "Stop"
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { icon, tooltip } from "../attach";
  import type { TaskNode } from "../../store";
  import type { TaskHost } from "../host.svelte";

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
  <div class="sx-detail-row sx-detail-focus">
    {#if shown && shown.phase === "focus"}
      <span class="sx-detail-focus-clock" class:is-paused={shown.paused}>{shown.clock}</span>
      <button
        class="sx-btn sx-btn-xs sx-focus-pause"
        data-focus-key="focus-pause"
        {@attach tooltip(withShortcut(shown.paused ? tr("focus.resume") : tr("focus.pause"), "F"))}
        onclick={() => ctx.focus?.togglePause()}
        ><span class="sx-btn-ic" {@attach icon(shown.paused ? "play" : "pause")}></span><span>{shown.paused ? tr("focus.resume") : tr("focus.pause")}</span></button
      >
      <button class="sx-btn sx-btn-xs sx-focus-stop" data-focus-key="focus-stop" onclick={() => void ctx.focus?.stop()}
        ><span class="sx-btn-ic" {@attach icon("square")}></span><span>{tr("focus.stop")}</span></button
      >
    {:else if shown && shown.phase === "away"}
      <button class="sx-btn sx-btn-xs sx-focus-away" data-focus-key="focus-away" onclick={() => ctx.showFocusAway()}>{tr("focus.awayShort")}</button>
    {:else if open}
      <button
        class="sx-btn sx-btn-xs sx-focus-start"
        data-focus-key="focus-start"
        {@attach tooltip(withShortcut(tr("focus.startFocus"), "F"))}
        onclick={() => void ctx.focus?.start(task.id)}
        ><span class="sx-btn-ic" {@attach icon("timer")}></span><span>{tr("focus.startFocus")}</span></button
      >
    {/if}
  </div>
{/if}
