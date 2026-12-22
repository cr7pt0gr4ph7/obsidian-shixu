<script lang="ts">
  // The focus chip below the header, in every section: the time and title of the running session or break, with
  // its buttons. On phones it is a bar of its own. Only this chip changes every second.
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { icon, tooltip } from "../attach";
  import type { ShixuViewContext } from "../context.svelte";

  // @tg: implements:: [[openspec:main-view#Focus chip in the header]]
  // @tg: implements:: [[openspec:mobile#Focus timer on phones]] {confidence: partial}
  // `ownTaskId`: on the "What now?" screen, the suggested task: its session shows no title, and F pauses it
  let { ctx, ownTaskId = null }: { ctx: ShixuViewContext; ownTaskId?: string | null } = $props();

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
  <div class="sx-focus-chip" class:is-break={d.phase === "break" || d.phase === "pendingBreak"} class:is-paused={d.paused && d.phase === "focus"}>
    <span class="sx-focus-ic" {@attach icon(chipIcon)}></span>
    {#if d.phase === "focus"}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span class="sx-focus-text" onclick={openTask}
        ><span class="sx-focus-clock">{d.clock}</span>{#if !own}<span class="sx-focus-sep">{" · "}</span><span class="sx-focus-title">{d.title}</span>{/if}</span
      >
      <button class="sx-btn sx-btn-xs sx-focus-pause" {@attach tooltip(withShortcut(d.paused ? tr("focus.resume") : tr("focus.pause"), pauseKey))} onclick={() => ctx.focus?.togglePause()}
        ><span class="sx-btn-ic" {@attach icon(d.paused ? "play" : "pause")}></span><span class="sx-btn-label">{d.paused ? tr("focus.resume") : tr("focus.pause")}</span></button
      >
      <button class="sx-btn sx-btn-xs sx-focus-stop" {@attach tooltip(tr("focus.stop"))} onclick={() => void ctx.focus?.stop()}
        ><span class="sx-btn-ic" {@attach icon("square")}></span><span class="sx-btn-label">{tr("focus.stop")}</span></button
      >
    {:else if d.phase === "break"}
      <span class="sx-focus-text"><span class="sx-focus-title">{tr("focus.break")}</span><span class="sx-focus-sep">{" "}</span><span class="sx-focus-clock">{d.clock}</span></span>
      <button class="sx-btn sx-btn-xs sx-focus-pause" {@attach tooltip(d.paused ? tr("focus.resume") : tr("focus.pause"))} onclick={() => ctx.focus?.togglePause()}
        ><span class="sx-btn-ic" {@attach icon(d.paused ? "play" : "pause")}></span><span class="sx-btn-label">{d.paused ? tr("focus.resume") : tr("focus.pause")}</span></button
      >
      <button class="sx-btn sx-btn-xs sx-focus-skip" onclick={() => ctx.focus?.skipBreak()}>{tr("focus.skipBreak")}</button>
    {:else if d.phase === "pendingBreak"}
      <span class="sx-focus-text"><span class="sx-focus-title">{tr("focus.breakReady", { time: d.clock })}</span></span>
      <button class="sx-btn sx-btn-xs sx-focus-start-break" onclick={() => ctx.focus?.startBreak()}>{tr("focus.startBreak")}</button>
      <button class="sx-btn sx-btn-xs sx-focus-skip" onclick={() => ctx.focus?.skipBreak()}>{tr("focus.skipBreak")}</button>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span class="sx-focus-text" onclick={openTask}><span class="sx-focus-title">{d.title}</span></span>
      <button class="sx-btn sx-btn-xs sx-focus-away" onclick={() => ctx.showFocusAway()}>{tr("focus.awayShort")}</button>
    {/if}
  </div>
{/if}
