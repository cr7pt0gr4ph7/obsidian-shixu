<script lang="ts">
  // "Unassigned" at the end of "My contexts": click to show only the tasks that belong to no context, click again to clear
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";

  let { ctx, count, active }: { ctx: ShixuViewContext; count: number; active: boolean } = $props();

  // @tg: implements:: [[openspec:contexts#Unassigned tasks]]
  async function onclick() {
    if (ctx.pendingMemoFlush) {
      await ctx.pendingMemoFlush();
      ctx.pendingMemoFlush = null;
    }
    ctx.mobileNavOpen = false;
    await ctx.setActiveContext(active ? null : { kind: "unassigned" });
  }
</script>

<!-- No menu and no ⋯ button: "Unassigned" can't be edited or deleted -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sx-rail-item sx-rail-context-item sx-rail-unassigned" class:is-active={active} data-rail-key="contexts:unassigned" {@attach tooltip(tr("view.unassignedTip"), { placement: "right" })} {onclick}>
  <div class="sx-rail-left">
    <span class="sx-rail-icon" {@attach icon("inbox")}></span>
    <span class="sx-rail-label">{tr("view.unassigned")}</span>
  </div>
  {#if count > 0}<span class="sx-rail-badge">{count}</span>{/if}
</div>
