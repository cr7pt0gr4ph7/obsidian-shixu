<script lang="ts">
  // Focus controls in the drawer's "Time" row: "Start focus" for an open task; while the shown task is the
  // focused one, its running time with "Pause" or "Resume" and "Stop"
  import { tr } from "@quiet-tasks/i18n";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import LabelButton from "@quiet-tasks/ui-controls/LabelButton.svelte";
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
      <LabelButton
        class="qx-btn qx-btn-xs qx-focus-pause"
        icon={shown.paused ? "play" : "pause"}
        label={shown.paused ? tr("focus.resume") : tr("focus.pause")}
        tip={withShortcut(shown.paused ? tr("focus.resume") : tr("focus.pause"), "F")}
        data-focus-key="focus-pause"
        onclick={() => ctx.focus?.togglePause()}
      />
      <LabelButton class="qx-btn qx-btn-xs qx-focus-stop" icon="square" label={tr("focus.stop")} data-focus-key="focus-stop" onclick={() => void ctx.focus?.stop()} />
    {:else if shown && shown.phase === "away"}
      <button class="qx-btn qx-btn-xs qx-focus-away" data-focus-key="focus-away" onclick={() => ctx.showFocusAway()}>{tr("focus.awayShort")}</button>
    {:else if open}
      <LabelButton
        class="qx-btn qx-btn-xs qx-focus-start"
        icon="timer"
        label={tr("focus.startFocus")}
        tip={withShortcut(tr("focus.startFocus"), "F")}
        data-focus-key="focus-start"
        onclick={() => void ctx.focus?.start(task.id)}
      />
    {/if}
  </div>
{/if}
