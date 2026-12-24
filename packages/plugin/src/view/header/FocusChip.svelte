<script lang="ts">
  // The focus chip below the header, in every section: the time and title of the running session or break, with
  // its buttons. On phones it is a bar of its own. Only this chip changes every second.
  import { tr } from "#obsidian-plugin/i18n";
  import { withShortcut } from "#obsidian-plugin/view/shortcuts";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";

  // @tg: implements:: [[openspec:main-view#Focus chip in the header]]
  // @tg: implements:: [[openspec:mobile#Focus timer on phones]] {confidence: partial}
  // `ownTaskId`: on the "What now?" screen, the suggested task: its session shows no title, and F pauses it
  let { ctx, ownTaskId = null }: { ctx: QxViewContext; ownTaskId?: string | null } = $props();

  const d = $derived.by(() => {
    void ctx.focusNow;
    void ctx.focusRev;
    return ctx.focus?.display() ?? null;
  });
  const chipIcon = $derived(d?.phase === "break" || d?.phase === "pendingBreak" ? "coffee" : "timer");
  // The F key pauses and resumes while the focused task is selected
  const pauseKey = $derived(d?.taskId && d.taskId === (ownTaskId ?? ctx.selectedId) ? "F" : null);
  const own = $derived(!!ownTaskId && d?.taskId === ownTaskId);

  function openTask() {
    const id = ctx.focus?.taskId;
    if (id) ctx.selectedId = id;
  }
</script>

{#if d}
  <div class="qx-focus-chip" class:is-break={d.phase === "break" || d.phase === "pendingBreak"} class:is-paused={d.paused && d.phase === "focus"}>
    <span class="qx-focus-ic" {@attach icon(chipIcon)}></span>
    {#if d.phase === "focus"}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span class="qx-focus-text" onclick={openTask}
        ><span class="qx-focus-clock">{d.clock}</span>{#if !own}<span class="qx-focus-sep">{" · "}</span><span class="qx-focus-title">{d.title}</span>{/if}</span
      >
      <button class="qx-btn qx-btn-xs qx-focus-pause" {@attach tooltip(withShortcut(d.paused ? tr("focus.resume") : tr("focus.pause"), pauseKey))} onclick={() => ctx.focus?.togglePause()}
        ><span class="qx-btn-ic" {@attach icon(d.paused ? "play" : "pause")}></span><span class="qx-btn-label">{d.paused ? tr("focus.resume") : tr("focus.pause")}</span></button
      >
      <button class="qx-btn qx-btn-xs qx-focus-stop" {@attach tooltip(tr("focus.stop"))} onclick={() => void ctx.focus?.stop()}
        ><span class="qx-btn-ic" {@attach icon("square")}></span><span class="qx-btn-label">{tr("focus.stop")}</span></button
      >
    {:else if d.phase === "break"}
      <span class="qx-focus-text"><span class="qx-focus-title">{tr("focus.break")}</span><span class="qx-focus-sep">{" "}</span><span class="qx-focus-clock">{d.clock}</span></span>
      <button class="qx-btn qx-btn-xs qx-focus-pause" {@attach tooltip(d.paused ? tr("focus.resume") : tr("focus.pause"))} onclick={() => ctx.focus?.togglePause()}
        ><span class="qx-btn-ic" {@attach icon(d.paused ? "play" : "pause")}></span><span class="qx-btn-label">{d.paused ? tr("focus.resume") : tr("focus.pause")}</span></button
      >
      <button class="qx-btn qx-btn-xs qx-focus-skip" onclick={() => ctx.focus?.skipBreak()}>{tr("focus.skipBreak")}</button>
    {:else if d.phase === "pendingBreak"}
      <span class="qx-focus-text"><span class="qx-focus-title">{tr("focus.breakReady", { time: d.clock })}</span></span>
      <button class="qx-btn qx-btn-xs qx-focus-start-break" onclick={() => ctx.focus?.startBreak()}>{tr("focus.startBreak")}</button>
      <button class="qx-btn qx-btn-xs qx-focus-skip" onclick={() => ctx.focus?.skipBreak()}>{tr("focus.skipBreak")}</button>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span class="qx-focus-text" onclick={openTask}><span class="qx-focus-title">{d.title}</span></span>
      <button class="qx-btn qx-btn-xs qx-focus-away" onclick={() => ctx.showFocusAway()}>{tr("focus.awayShort")}</button>
    {/if}
  </div>
{/if}
