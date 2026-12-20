<script lang="ts">
  // Sidebar group heading: clicking the heading (including the collapse arrow) collapses / expands the group; state is saved in settings
  import type { Snippet } from "svelte";
  import { tr } from "../../i18n";
  import type { RailGroupKey } from "../../settings";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import { isRailGroupCollapsed, setRailGroupCollapsed } from "./rail";

  let { ctx, key, label, children }: { ctx: ShixuViewContext; key: RailGroupKey; label: string; children?: Snippet } = $props();

  const collapsed = $derived.by(() => {
    void ctx.rev;
    return isRailGroupCollapsed(ctx, key);
  });

  // @tg: implements:: [[openspec:sidebar#Collapsible groups]]
  async function toggle() {
    await setRailGroupCollapsed(ctx, key, !collapsed);
    ctx.render();
  }
</script>

<div class="sx-rail-group sx-rail-group-row" class:is-collapsed={collapsed}>
  <button class="sx-rail-group-toggle" aria-expanded={!collapsed} {@attach tooltip(collapsed ? tr("common.expand") : tr("common.collapse"), { placement: "right" })} onclick={toggle}>
    <span>{label}</span>
    <span class="sx-rail-group-chevron" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
  </button>
  {@render children?.()}
</div>
