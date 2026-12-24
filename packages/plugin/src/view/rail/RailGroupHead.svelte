<script lang="ts">
  // Sidebar group heading: clicking the heading (including the collapse arrow) collapses / expands the group; state is saved in settings
  import type { Snippet } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import type { RailGroupKey } from "@quiet-tasks/task-store/settings";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import CollapseToggle from "@quiet-tasks/ui-controls/CollapseToggle.svelte";
  import { isRailGroupCollapsed, setRailGroupCollapsed } from "./rail";

  let { ctx, key, label, children }: { ctx: QxViewContext; key: RailGroupKey; label: string; children?: Snippet } = $props();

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
  <CollapseToggle
    class="qx-rail-group-toggle"
    chevronClass="qx-rail-group-chevron"
    {label}
    {collapsed}
    onToggle={toggle}
    tip={collapsed ? tr("common.expand") : tr("common.collapse")}
  />
  {@render children?.()}
</div>
