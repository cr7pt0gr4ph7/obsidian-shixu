<script lang="ts">
  // A context entry in the sidebar: click to choose the context, click again to clear the choice; right-click or ⋯ for its menu
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import { openContextMenu } from "./menus";

  let { ctx, name, count, active }: { ctx: ShixuViewContext; name: string; count: number; active: boolean } = $props();

  // @tg: implements:: [[openspec:contexts#Choosing a context]]
  async function onclick() {
    if (ctx.pendingMemoFlush) {
      await ctx.pendingMemoFlush();
      ctx.pendingMemoFlush = null;
    }
    ctx.mobileNavOpen = false;
    await ctx.setActiveContext(active ? null : name);
  }

  // @tg: implements:: [[openspec:contexts#Context menu]]
  function openMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openContextMenu(ctx, ev, name);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  class="sx-rail-item sx-rail-context-item sx-rail-has-more"
  class:is-active={active}
  data-rail-key="contexts:{name}"
  {onclick}
  oncontextmenu={openMenu}
>
  <div class="sx-rail-left">
    <span class="sx-rail-icon" {@attach icon("layers")}></span>
    <span class="sx-rail-label">{name}</span>
  </div>
  <span class="sx-rail-trail">
    <span class="sx-rail-slot">
      {#if count > 0}<span class="sx-rail-badge">{count}</span>{/if}
      <button class="sx-rail-more clickable-icon" aria-label={tr("view.moreOptions")} onclick={openMenu} {@attach icon("ellipsis")}></button>
    </span>
  </span>
</div>
