<script lang="ts">
  // "Unassigned" at the end of "My contexts": click to show only the tasks that belong to no context, click again to clear, Shift+click to show them too, Ctrl/Cmd+click to hide them
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { keepShiftClickFromSelecting } from "#obsidian-plugin/view/filters";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";

  let { ctx, count, active, negated }: { ctx: QxViewContext; count: number; active: boolean; negated: boolean } = $props();

  const uid = $props.id();

  // @tg: implements:: [[openspec:contexts#Unassigned tasks]] {reviewed: "fp:a6e24f82aec1"}
  async function onclick(ev: MouseEvent) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.mobileNavOpen = false;
    await ctx.clickContext(ev, { kind: "unassigned" });
  }
</script>

<!-- No menu and no ⋯ button: "Unassigned" can't be edited or deleted -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="qx-rail-item qx-rail-context-item qx-rail-unassigned" class:is-active={active} class:is-negated={negated} class:is-negating={ctx.negateHeld} role="link" tabindex="0" aria-current={active ? "true" : undefined} aria-labelledby="{uid} {uid}-n" data-rail-key="contexts:unassigned" {@attach tooltip(tr("view.unassignedTip"), { placement: "right" })} onmouseenter={(ev) => ctx.trackNegate(ev)} onmousedown={keepShiftClickFromSelecting} {onclick}>
  <div class="qx-rail-left">
    <!-- Same badge as the context icons, in a neutral color; it opens nothing -->
    <span class="qx-list-ic qx-list-ic-xs c-slate qx-unassigned-ic" {@attach icon("inbox")}></span>
    <span class="qx-rail-label" id={uid}>{negated ? "-" : ""}{tr("view.unassigned")}</span>
  </div>
  <!-- The trail keeps the row as tall as the context rows, whose ⋯ button is 20px high -->
  <span class="qx-rail-trail">
    {#if count > 0}<span class="qx-rail-badge" id="{uid}-n">{count}</span>{/if}
  </span>
</div>
