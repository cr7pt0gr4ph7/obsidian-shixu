<script lang="ts">
  // Sidebar group heading: clicking the heading (including the collapse arrow) collapses / expands the group; state is saved in settings
  import type { Snippet } from "svelte";
  import { tr } from "#obsidian-plugin/i18n";
  import type { RailGroupKey } from "#obsidian-plugin/settings/index";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { isRailGroupCollapsed, setRailGroupCollapsed } from "./rail";

  let { ctx, key, label, children }: { ctx: QxViewContext; key: RailGroupKey; label: string; children?: Snippet } = $props();

  const uid = $props.id();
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

<div class="qx-rail-group qx-rail-group-row" class:is-collapsed={collapsed}>
  <button class="qx-rail-group-toggle" aria-expanded={!collapsed} aria-labelledby={uid} {@attach tooltip(collapsed ? tr("common.expand") : tr("common.collapse"), { placement: "top" })} onclick={toggle}>
    <span id={uid}>{label}</span>
    <span class="qx-rail-group-chevron" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
  </button>
  {@render children?.()}
</div>
