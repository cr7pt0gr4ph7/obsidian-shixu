<script lang="ts">
  // A context entry in the sidebar: click to choose the context, click again to clear the choice; right-click or ⋯ for its menu
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import { listColorClass, listColorVar } from "../../store";
  import { openContextDialog, openContextMenu } from "./menus";

  let {
    ctx,
    name,
    color,
    iconId,
    tip,
    count,
    active,
  }: { ctx: ShixuViewContext; name: string; color: string; iconId: string; tip: string; count: number; active: boolean } = $props();

  // @tg: implements:: [[openspec:contexts#Choosing a context]] {reviewed: "fp:cbae66d55e7e"}
  async function onclick() {
    if (ctx.pendingMemoFlush) {
      await ctx.pendingMemoFlush();
      ctx.pendingMemoFlush = null;
    }
    ctx.mobileNavOpen = false;
    await ctx.setActiveContext(active ? null : { kind: "context", name });
  }

  /** The icon opens "Edit context", where the color and icon are chosen, as a list's icon opens "List appearance" */
  // @tg: implements:: [[openspec:contexts#Context color and icon]] {reviewed: "fp:cbae66d55e7e"}
  function openEdit(ev: MouseEvent) {
    ev.stopPropagation();
    openContextDialog(ctx, name);
  }

  // @tg: implements:: [[openspec:contexts#Context menu]] {reviewed: "fp:cbae66d55e7e"}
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
  {@attach tooltip(tip, { placement: "right" })}
  {onclick}
  oncontextmenu={openMenu}
>
  <div class="sx-rail-left">
    <span class="sx-list-ic sx-list-ic-xs {listColorClass(color)}" style:--sx-c={listColorVar(color)} {@attach tooltip(tr("view.editContext"), { placement: "top" })} onclick={openEdit} {@attach icon(iconId)}></span>
    <span class="sx-rail-label">{name}</span>
  </div>
  <span class="sx-rail-trail">
    <span class="sx-rail-slot">
      {#if count > 0}<span class="sx-rail-badge">{count}</span>{/if}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="sx-rail-more clickable-icon" {@attach tooltip(tr("view.moreOptions"), { placement: "right" })} onclick={openMenu} {@attach icon("ellipsis")}></button>
    </span>
  </span>
</div>
